/* =====================================================================
   su-kien.js: trạng thái thẻ sự kiện ở trang chủ và trang /events/. Cần dat-ve.js nạp trước.

   Trang chỉ build lại khi có thay đổi, nên trạng thái luôn tính theo giờ thật (giờ Hà Nội) và số chỗ thật:
     soon    sắp mở bán          Nhắc mình khi mở bán
     open    đang mở bán         Đặt vé (chữ `cta` trong events.yml)
     low     sắp hết vé          Đặt vé
     door    hết đặt trước       Xem vé tại điểm (thẻ ghi còn bao nhiêu chỗ, chỉ khi có `tai_cua`)
     full    hết vé              Báo mình khi có đêm mới
     closed  đã đóng bán trước   Xem thông tin vé tại cửa (nếu có `tai_cua`), không thì Hỏi chỗ còn lại
     past    đã diễn ra          Xem lại sự kiện
     none    chưa có lịch mới    Báo mình khi có lịch
   Quy tắc nằm ở HNB.eventState (dat-ve.js), ngày giờ và link backend ở _data/events.yml.
   Còn vé hay hết vé luôn đọc từ Google Sheet: đừng ghi cứng số chỗ còn lại vào events.yml hay vào trang.

   <div data-ev-list="upcoming" data-on-past="move|hide">  hide: bỏ thẻ đã qua (trang chủ) · move: chuyển xuống danh sách đã diễn ra
   thẻ có data-cho-lich (trang từng nhà): ẩn tới khi đọc được lịch thật và còn buổi sắp tới
   <div data-ev-list="past"> · <p data-ev-empty> hiện khi không còn sự kiện nào · <section data-ev-section> ẩn khi trống
   ===================================================================== */
(function () {
  "use strict";
  var HNB = window.HNB, EN = document.documentElement.lang === "en";
  var T = EN ? {
    tag: { soon: "Opening soon", low: "{n} seats left", door: "{n} seats at the door", full: "Sold out", closed: "Booking closed", past: "Past", none: "New dates soon", open: "Booking open" },
    cta: { soon: "Remind me when it opens", door: "See door tickets", full: "Tell me about the next one", cua: "See door tickets", closed: "Ask about seats left", past: "Look back", none: "Tell me when dates open" },
    none: "Weekend brunch · see you next season", next: "Next: ", more: " · {n} dates left", qt: "You are asking about: {ten}.",
    dow: ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"]
  } : {
    tag: { soon: "Sắp mở bán", low: "Còn {n} chỗ", door: "Còn {n} chỗ tại điểm", full: "Hết vé", closed: "Đã đóng bán trước", past: "Đã diễn ra", none: "Chưa có lịch mới", open: "Đang mở đặt chỗ" },
    cta: { soon: "Nhắc mình khi mở bán", door: "Xem vé tại điểm", full: "Báo mình khi có đêm mới", cua: "Xem thông tin vé tại cửa", closed: "Hỏi chỗ còn lại", past: "Xem lại sự kiện", none: "Báo mình khi có lịch" },
    none: "Brunch cuối tuần · hẹn bạn mùa tới", next: "Buổi gần nhất: ", more: " · còn {n} buổi", qt: "Bạn đang hỏi về: {ten}.",
    dow: ["Chủ Nhật", "Thứ Hai", "Thứ Ba", "Thứ Tư", "Thứ Năm", "Thứ Sáu", "Thứ Bảy"]
  };
  function role(card, r) { return card.querySelector('[data-role="' + r + '"]'); }
  function set(e, v) { if (e && e.textContent !== v) e.textContent = v; }

  /* ---------- Nguồn số liệu thật ----------
     Vé theo chỗ (Countdown, Jazz): action=stats của Apps Script. Đặt theo buổi: thêm một mục vào BUOI rồi đặt `live: <tên>` trong events.yml. */
  var BUOI = {
    dragbrunch: function (d) {
      return (d && d.events || []).map(function (e) {
        var m = String(e.date || e.id || "").match(/\d{4}-\d{2}-\d{2}/), st = String(e.status || "open").toLowerCase();
        return { iso: m ? m[0] : "", open: st === "open", visible: st === "open" || st === "coming_soon" };
      }).filter(function (s) { return s.iso && s.visible; });
    }
  };
  function fetchLive(card) { // nhớ 2 phút trong phiên, để đi qua lại giữa các trang không hỏi lại
    var url = card.dataset.api, src = BUOI[card.dataset.live], K = "hnb_ve:" + card.dataset.slug;
    try { var c = JSON.parse(sessionStorage.getItem(K)); if (c && Date.now() - c.at < 12e4) return Promise.resolve(c.v); } catch (e) { }
    return HNB.fetchJson(url + (src ? "?action=getAll" : "?action=stats"), {}, 20000).then(function (r) {
      if (!r || r.ok === false) throw new Error("stats");
      var v = src ? { sessions: src(r) } : { online: r.online === false ? false : null, closes: r.closesAt, left: r.seats && r.seats.left, cap: r.seats && r.seats.cap, door: card.dataset.cua && r.seats ? r.seats.doorLeft : null };
      try { sessionStorage.setItem(K, JSON.stringify({ at: Date.now(), v: v })); } catch (e) { }
      return v;
    });
  }

  var home = document.querySelector('[data-on-past="hide"]');
  function notifyUrl(slug) { return (EN ? "/en" : "") + "/events/?quan-tam=" + encodeURIComponent(slug) + "#bao-minh"; }

  function paint(card) {
    var d = card.dataset, live = card.live || {}, st = HNB.eventState({ open: d.opens, close: live.closes || d.closes, end: d.ends }, live); // giờ đóng bán: Sheet trước, events.yml sau
    if (d.live && !card.live && st === "open") return; // đặt theo buổi mà chưa có lịch thật: giữ chữ có sẵn, không đoán
    if (card.classList.contains("is-past")) st = "past";
    d.state = st;
    var tag = role(card, "tag"), cta = role(card, "cta"), a = cta.closest("a"), n = st === "door" ? live.door : live.left;
    var chu = st === "open" && !d.live ? d.tag : T.tag[st].replace("{n}", n).replace(/^1 seats/, "1 seat");
    tag.className = "ev-tag" + (st === "past" ? " done" : /open|low|door/.test(st) ? " live" : ""); set(tag, chu);
    set(cta, st === "closed" ? T.cta[d.cua ? "cua" : "closed"] : T.cta[st] || d.cta);
    a.href = /^(soon|full|none)$/.test(st) ? notifyUrl(d.slug) : d.url + (/closed|door/.test(st) ? "#ve" : "");
    if (live.sessions) {
      var when = role(card, "when"), today = HNB.hanoiDate();
      var next = live.sessions.filter(function (s) { return s.iso >= today; }).sort(function (x, y) { return x.iso < y.iso ? -1 : 1; });
      if (card.hasAttribute("data-cho-lich")) card.hidden = !next.length;
      if (!next.length) return set(when, T.none);
      var p = next[0].iso.split("-").map(Number);
      set(when, T.next + T.dow[new Date(p[0], p[1] - 1, p[2]).getDay()] + " " + p[2] + "/" + p[1] + "/" + p[0] + (next.length > 1 ? T.more.replace("{n}", next.length) : ""));
    }
  }
  function move() { // thẻ đã qua giờ kết thúc
    document.querySelectorAll('[data-ev-list="upcoming"]').forEach(function (list) {
      var past = document.querySelector('[data-ev-list="past"]');
      list.querySelectorAll('.ev[data-state="past"]').forEach(function (card) {
        card.classList.add("is-past");
        if (list.dataset.onPast === "hide") card.remove(); else if (past) past.insertBefore(card, past.firstChild);
      });
      var empty = list.parentNode.querySelector("[data-ev-empty]"); if (empty) empty.hidden = !!list.querySelector(".ev");
    });
    document.querySelectorAll("[data-ev-section]").forEach(function (s) { s.hidden = !s.querySelector(".ev:not([hidden])"); });
  }
  var cards = [].slice.call(document.querySelectorAll(".ev"));
  function tick() { cards.forEach(function (c) { if (document.contains(c)) paint(c); }); move(); }
  tick(); setInterval(tick, 60000);

  // chỉ hỏi số chỗ khi thẻ sắp vào màn hình
  function ask(card) { if (card.asked || card.dataset.state === "past") return; card.asked = true; fetchLive(card).then(function (v) { card.live = v; tick(); }, function () { /* lỗi mạng: giữ nội dung theo lịch */ }); }
  var need = cards.filter(function (c) { return c.dataset.api && !c.classList.contains("is-past"); });
  if ("IntersectionObserver" in window) {
    var io = new IntersectionObserver(function (l) { l.forEach(function (x) { if (x.isIntersecting) { io.unobserve(x.target); ask(x.target); } }); }, { rootMargin: "300px" });
    need.forEach(function (c) { if (c.hidden) addEventListener("load", function () { ask(c); }); else io.observe(c); }); // thẻ đang ẩn thì không bao giờ "vào màn hình"
  } else need.forEach(ask);

  /* ---------- "Báo mình": nhớ khách hỏi về sự kiện nào ---------- */
  var box = document.getElementById("bao-minh");
  function care(slug, focus) {
    var card = document.querySelector('.ev[data-slug="' + slug + '"]'); if (!card || !box || !box.hnbQuanTam) return;
    var ten = card.querySelector(".ev-title").textContent.trim();
    box.hnbQuanTam(ten, slug, T.qt.replace("{ten}", ten));
    if (focus) { box.scrollIntoView({ behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" }); var i = box.querySelector("input"); if (i) i.focus({ preventScroll: true }); }
  }
  if (box) {
    var q = new URLSearchParams(location.search).get("quan-tam"); if (q && /^[\w-]+$/.test(q)) care(q);
    document.addEventListener("click", function (e) {
      var a = e.target.closest && e.target.closest('.ev a[href*="quan-tam="]'); if (!a || e.ctrlKey || e.metaKey || e.shiftKey) return;
      e.preventDefault(); care(a.closest(".ev").dataset.slug, true);
    });
  }

  /* ---------- "Tìm lại vé" ở trang danh sách ---------- */
  if (HNB.timVe && document.querySelector("[data-tim-ve]")) {
    var nights = cards.filter(function (c) { return c.dataset.luu; }).map(function (c) {
      var u = c.dataset.api;
      return {
        slug: c.dataset.slug, name: c.querySelector(".ev-title").textContent.trim(), subject: c.dataset.thu, url: c.dataset.url, storeKey: c.dataset.luu,
        api: { get: function (p) { return HNB.fetchJson(u + "?" + new URLSearchParams(p), {}); }, post: function (p) { return HNB.fetchJson(u, { method: "POST", headers: { "Content-Type": "text/plain;charset=utf-8" }, body: JSON.stringify(p) }); } }
      };
    });
    if (nights.length) HNB.timVe({ nights: nights, inbox: "https://m.me/Hanoi.Neighbors" }); else document.querySelectorAll("[data-tim-ve]").forEach(function (b) { b.hidden = true; });
  }
})();
