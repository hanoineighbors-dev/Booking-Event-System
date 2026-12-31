/* =====================================================================
   dat-ve.js: phần tính toán dùng chung cho các trang đặt vé và danh sách sự kiện.
   Chỉ có hàm thuần (không đụng vào trang), nên chạy được cả trong trình duyệt (window.HNB) lẫn Node.
   Test: node test/dat-ve.test.js

   Giá, số chỗ, quà LUÔN lấy từ backend (action=stats). Ở đây chỉ so sánh các cách mua mà backend
   đang bán, không tự đặt ra ưu đãi. Backend tính lại tiền lần nữa khi tạo đơn.
   ===================================================================== */
(function (g) {
  "use strict";
  var HNB = g.HNB = g.HNB || {};

  // 1.050.000đ, bản tiếng Anh 1,050,000 VND (dấu chấm dễ bị khách nước ngoài đọc thành số lẻ)
  HNB.money = function (n) { var en = HNB.lang === "en"; return String(Math.round(Number(n) || 0)).replace(/\B(?=(\d{3})+(?!\d))/g, en ? "," : ".") + (en ? " VND" : "đ"); };
  HNB.k = function (n) { return n % 1000 ? HNB.money(n) : n / 1000 + "k"; }; // 350000 -> 350k
  HNB.esc = function (s) { return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); };
  HNB.pad = function (n) { return (n < 10 ? "0" : "") + n; };

  /* ---------- Thông tin khách ----------
     Số Việt Nam (0..., 84...) và số quốc tế (+65..., 0065...). Tối đa 15 chữ số theo chuẩn E.164. */
  HNB.phoneOk = function (v) {
    v = String(v || "").trim();
    if (!/^\+?[\d\s().-]+$/.test(v)) return false;
    var so = v.replace(/\D/g, "");
    if (v[0] !== "+" && /^0[1-9]/.test(so)) return so.length >= 10 && so.length <= 11;
    return so.length >= 9 && so.length <= 15;
  };
  HNB.emailOk = function (v) { return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(String(v || "").trim()); };

  /* ---------- Vé nhóm ----------
     info: { tickets: { ve: {price, seats, pay, perk}, ... }, maxPerOrder: {...}, seats: {left} }
     qty:  { ve: 5, nhom4: 0, ... } */
  HNB.summary = function (info, qty) {
    var r = { total: 0, units: 0, people: 0, gift: 0, perks: 0, perkNames: {} };
    Object.keys(info.tickets).forEach(function (k) {
      var q = qty[k] || 0, t = info.tickets[k];
      r.total += q * t.price; r.units += q; r.people += q * t.seats; r.gift += q * (t.seats - t.pay);
      if (t.perk && q) { r.perks += q; r.perkNames[t.perk] = (r.perkNames[t.perk] || 0) + q; }
    });
    return r;
  };
  // mọi cách mua đủ đúng `people` người trong giới hạn mỗi đơn
  function plans(info, people) {
    var keys = Object.keys(info.tickets), out = [];
    (function go(i, left, items) {
      if (i === keys.length) { if (left === 0) out.push(items); return; }
      var k = keys[i], n = Math.min(info.maxPerOrder[k] || 0, Math.floor(left / info.tickets[k].seats));
      for (var q = 0; q <= n; q++) { var c = Object.assign({}, items); c[k] = q; go(i + 1, left - q * info.tickets[k].seats, c); }
    })(0, people, {});
    return out.map(function (items) { var s = HNB.summary(info, items); s.items = items; return s; });
  }
  function byPrice(a, b) { return a.total - b.total || b.perks - a.perks || a.units - b.units; }

  /* Gợi ý đổi vé cho lựa chọn hiện tại. Trả về tối đa 2 cách, cách lợi nhất đứng đầu:
     { items, total, people, gift, perks, save, more }
       save: số tiền bớt được so với hiện tại · more: 1 nếu cách này thêm được một người
     Không bao giờ gợi ý cách đắt hơn hoặc mất quà đang có. */
  HNB.offers = function (info, qty) {
    var cur = HNB.summary(info, qty), left = info.seats ? info.seats.left : Infinity;
    if (!cur.units || cur.people > left) return [];
    function ok(p) { return p.total <= cur.total && p.perks >= cur.perks; }
    var same = plans(info, cur.people).filter(function (p) { return ok(p) && (p.total < cur.total || p.perks > cur.perks); }).sort(byPrice);
    var best = same[0], out = best ? [best] : [];
    // cùng số người, trả thêm chút (vẫn không quá số đang trả) để có thêm quà: để khách tự chọn
    var gift = best && same.filter(function (p) { return p.perks > best.perks; }).sort(function (a, b) { return b.perks - a.perks || a.total - b.total || a.units - b.units; })[0];
    if (gift) out.push(gift);
    // thêm một người mà giá không tăng, hoặc có thêm quà
    if (out.length < 2 && cur.people + 1 <= left) {
      var base = best ? best.total : cur.total, perks = best ? best.perks : cur.perks;
      var more = plans(info, cur.people + 1).filter(function (p) { return ok(p) && (p.total <= base || p.perks > perks); }).sort(byPrice)[0];
      if (more) out.push(more);
    }
    return out.map(function (p) { return Object.assign({}, p, { save: cur.total - p.total, more: p.people - cur.people }); });
  };

  /* ---------- Trạng thái sự kiện ----------
     e: { open, close, start, end } (chuỗi giờ có +07:00, thiếu cũng được)
     live (nếu đã hỏi được backend): { online, left, cap, door } hoặc { sessions: [{iso, open}] } cho sự kiện theo buổi
       left: chỗ đặt trước còn lại · door: chỗ bán tại điểm còn lại (bỏ trống nếu đêm đó không bán tại điểm)
     Trả về: soon (sắp mở bán) · open · low (sắp hết) · door (hết hoặc đóng đặt trước, còn chỗ tại điểm) · full (hết sạch)
             closed (đã đóng đặt trước, chưa biết ở điểm còn chỗ không) · past · none (chưa có lịch) */
  HNB.hanoiDate = function (now) { return new Date((now || Date.now()) + 7 * 36e5).toISOString().slice(0, 10); };
  HNB.lowAt = function (cap) { return Math.max(10, Math.ceil((cap || 0) * .15)); };
  HNB.eventState = function (e, live, now) {
    now = now || Date.now(); live = live || {};
    function t(v) { var x = v ? new Date(v).getTime() : NaN; return isNaN(x) ? 0 : x; }
    if (t(e.end) && t(e.end) <= now) return "past";
    if (live.sessions) {
      var next = live.sessions.filter(function (s) { return s.iso >= HNB.hanoiDate(now); });
      return !next.length ? "none" : next.some(function (s) { return s.open; }) ? "open" : "soon";
    }
    if (t(e.open) > now) return "soon";
    var dong = live.online === false || (live.online == null && t(e.close) && t(e.close) <= now), het = live.left != null && live.left <= 0;
    if (live.door != null && (dong || het)) return live.door > 0 ? "door" : "full";
    if (dong) return "closed";
    if (live.left != null) { if (het) return "full"; if (live.left <= HNB.lowAt(live.cap)) return "low"; }
    return "open";
  };

  /* ---------- Trạng thái đơn ----------
     Sheet ghi trạng thái bằng tiếng Việt. Trang chỉ dùng: pay (chờ thanh toán) · wait (chờ xác nhận) · done · cancel */
  HNB.stage = function (status) {
    return { "Đã xác nhận": "done", "Đã huỷ": "cancel", "Khách báo đã chuyển": "wait", "Chờ chuyển khoản": "pay" }[status] || "pay";
  };
  // mã lỗi của backend. Bản backend cũ chưa gửi `code` cho mọi lỗi nên nhận theo câu chữ.
  HNB.errCode = function (r) {
    if (!r) return "SYS";
    if (r.code) return r.code;
    var m = String(r.error || "");
    return /ít nhất một/.test(m) ? "EMPTY" : /chưa đủ/.test(m) ? "INPUT" : /Không tìm thấy/.test(m) ? "NOT_FOUND" : /đông người/.test(m) ? "BUSY" : "SYS";
  };

  if (typeof module !== "undefined" && module.exports) { module.exports = HNB; return; }

  /* ===================== Từ đây chỉ dùng trong trình duyệt ===================== */

  // Đo lường: do-luong.js nhận và chỉ gửi khi khách đã đồng ý. Trả về true nếu đã gửi.
  HNB.track = function (name, params) {
    // do-luong.js nạp kiểu defer nên có thể chưa chạy: đợi trang đọc xong rồi gửi
    if (!g.hnbDo && document.readyState === "loading") { document.addEventListener("DOMContentLoaded", function () { HNB.track(name, params); }); return false; }
    try { return !!(g.hnbDo && g.hnbDo(name, params || {})); } catch (e) { return false; } };

  /* Chữ đổi theo tình trạng vé thật. Viết sẵn mọi trường hợp trong HTML, trang tự chọn câu đúng, không phải sửa trang khi hết vé:
       <p data-khi="open low">Đặt trước…</p>  <p data-khi="door" hidden>Còn <b data-so="door"></b> chỗ tại điểm</p>  <p data-khi="full" hidden>Hết vé</p>
     data-khi: các trạng thái của HNB.eventState. data-so: tên một số trong `so` (left, door, cap, gia…). Câu không có `hidden` là câu hiện khi chưa có số liệu. */
  HNB.theoVe = function (st, so) {
    document.body.setAttribute("data-ve", st);
    document.querySelectorAll("[data-khi]").forEach(function (e) { e.hidden = (" " + e.getAttribute("data-khi") + " ").indexOf(" " + st + " ") < 0; });
    document.querySelectorAll("[data-so]").forEach(function (e) { var v = so && so[e.getAttribute("data-so")]; if (v != null && e.textContent !== String(v)) e.textContent = v; });
  };

  // Gọi backend có giới hạn thời gian: Apps Script có lúc treo, đừng để khách nhìn nút quay mãi
  HNB.fetchJson = function (url, o, ms) {
    var c = g.AbortController ? new AbortController() : null, t = c && setTimeout(function () { c.abort(); }, ms || 60000);
    if (c) o = Object.assign({}, o, { signal: c.signal });
    return fetch(url, o).then(function (r) { return r.json(); }).then(function (x) { clearTimeout(t); return x; }, function (e) { clearTimeout(t); throw e; });
  };

  /* Mã của một lần bấm đặt vé. Mạng rớt rồi khách bấm lại với cùng nội dung thì mã giữ nguyên,
     backend trả lại đúng đơn đã tạo thay vì tạo thêm đơn mới. */
  HNB.bookingKey = function (slug, payload) {
    var K = "hnb_lan_dat:" + slug, sig = JSON.stringify(payload), old = null;
    try { old = JSON.parse(sessionStorage.getItem(K)); } catch (e) { }
    if (old && old.sig === sig) return old.key;
    var key = "";
    var b = new Uint8Array(16); g.crypto.getRandomValues(b); b.forEach(function (x) { key += ("0" + x.toString(16)).slice(-2); });
    try { sessionStorage.setItem(K, JSON.stringify({ sig: sig, key: key })); } catch (e) { }
    return key;
  };
  HNB.bookingDone = function (slug) { try { sessionStorage.removeItem("hnb_lan_dat:" + slug); } catch (e) { } };

  // Chép chữ. Trả về Promise<boolean>, để nút chỉ báo "Đã chép" khi chép được thật
  HNB.copy = function (v) {
    function old() {
      var a = document.createElement("textarea"), f = document.activeElement, ok = false;
      a.value = v; a.setAttribute("readonly", ""); a.style.cssText = "position:fixed;top:0;left:0;opacity:0;font-size:16px";
      (document.querySelector("[role=dialog]:not([hidden])") || document.body).appendChild(a); a.select(); a.setSelectionRange(0, v.length);
      try { ok = document.execCommand("copy"); } catch (e) { }
      a.remove(); if (f && f.focus) f.focus({ preventScroll: true });
      return ok;
    }
    if (navigator.clipboard && g.isSecureContext) return navigator.clipboard.writeText(v).then(function () { return true; }, old);
    return Promise.resolve(old());
  };

  // Giữ tiêu điểm bàn phím trong hộp đang mở
  HNB.trap = function (box, e) {
    if (e.key !== "Tab") return;
    var f = [].filter.call(box.querySelectorAll("a[href],button,input,textarea,select,summary"), function (x) { return !x.disabled && x.tabIndex >= 0 && x.offsetParent !== null; });
    if (!f.length) return;
    var a = document.activeElement, i = f.indexOf(a);
    if (e.shiftKey && i <= 0) { e.preventDefault(); f[f.length - 1].focus(); }
    else if (!e.shiftKey && (i === f.length - 1 || !box.contains(a))) { e.preventDefault(); f[0].focus(); }
  };

  // Vẽ mã QR (cần vendor/qrcode.js của trang sự kiện; HNB.needQr tải khi dùng tới)
  var qrWait;
  HNB.needQr = function (src) {
    if (g.qrcode) return Promise.resolve();
    return qrWait || (qrWait = new Promise(function (ok, no) { var s = document.createElement("script"); s.src = src; s.onload = function () { ok(); }; s.onerror = function () { qrWait = null; no(); }; document.head.appendChild(s); }));
  };
  HNB.drawQr = function (cv, text, size) {
    var qr = g.qrcode(0, "M"); qr.addData(text); qr.make();
    var n = qr.getModuleCount(), q = 2, cell = Math.floor(size / (n + q * 2)), c = cv.getContext("2d");
    cv.width = cv.height = cell * (n + q * 2); c.fillStyle = "#fff"; c.fillRect(0, 0, cv.width, cv.height); c.fillStyle = "#1a1a18";
    for (var r = 0; r < n; r++) for (var k = 0; k < n; k++) if (qr.isDark(r, k)) c.fillRect((k + q) * cell, (r + q) * cell, cell, cell);
    return cv;
  };
})(typeof window !== "undefined" ? window : globalThis);
