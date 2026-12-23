/* =====================================================================
   site.js: phần dùng chung cho mọi trang chính.
   1. Hiện dần các khối .rv khi cuộn tới
   2. Danh sách sự kiện: tự chuyển thẻ đã qua giờ kết thúc (data-ends)
   3. Trạng thái "live" của sự kiện đặt chỗ theo buổi (data-live)
   4. Đổi tiếng Việt/Anh mà vẫn ở đúng chỗ đang xem (data-doi-tieng)
   ===================================================================== */
(function () {
  "use strict";
  var EN = document.documentElement.lang === "en";

  /* ---------- 1. Hiện dần khi cuộn ---------- */
  var rv = document.querySelectorAll(".rv");
  if (!("IntersectionObserver" in window)) {
    rv.forEach(function (e) { e.classList.add("in"); });
  } else {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (en.isIntersecting) { en.target.classList.add("in"); io.unobserve(en.target); }
      });
    }, { rootMargin: "0px 0px -6% 0px", threshold: 0.08 });
    rv.forEach(function (e, k) {
      e.style.transitionDelay = Math.min((k % 4) * 80, 240) + "ms";
      io.observe(e);
    });
  }

  /* ---------- 2. Sự kiện đã qua ----------
     Trang được build lúc có thay đổi, nên sự kiện kết thúc sau lần build cuối
     vẫn nằm ở "Sắp diễn ra". Đoạn này sửa lại theo giờ thật của khách.
     <div data-ev-list="upcoming" data-on-past="move|mark|hide">  danh sách sắp diễn ra
                                     (hide: bỏ thẻ đi, dùng ở trang chủ; move: chuyển sang danh sách đã diễn ra; mark: đánh dấu, để nguyên chỗ)
     <div data-ev-list="past">                               danh sách đã diễn ra
     <p data-ev-empty>                                        hiện khi hết sự kiện sắp diễn ra */
  function markPast(card) {
    card.classList.add("is-past");
    card.removeAttribute("data-live");
    var tag = card.querySelector('[data-role="tag"]');
    if (tag) { tag.className = "ev-tag done"; tag.textContent = EN ? "Past" : "Đã diễn ra"; }
    var cta = card.querySelector('[data-role="cta"]');
    if (cta) cta.textContent = EN ? "Look back" : "Xem lại";
  }

  var now = Date.now();
  document.querySelectorAll('[data-ev-list="upcoming"]').forEach(function (list) {
    var mode = list.getAttribute("data-on-past") || "move";
    var pastList = document.querySelector('[data-ev-list="past"]');
    list.querySelectorAll(".ev[data-ends]:not(.is-past)").forEach(function (card) {
      var end = Date.parse(card.getAttribute("data-ends"));
      if (isNaN(end) || end > now) return;
      markPast(card);
      if (mode === "hide") { card.remove(); return; }
      if (mode === "move" && pastList) pastList.insertBefore(card, pastList.firstChild);
    });
    var empty = list.parentNode.querySelector("[data-ev-empty]");
    if (empty) empty.hidden = !!list.querySelector(".ev:not(.is-past)");
  });
  document.querySelectorAll("[data-ev-section]").forEach(function (sec) {
    sec.hidden = !sec.querySelector(".ev");
  });

  /* ---------- 3. Trạng thái live ----------
     Mỗi nguồn trả về danh sách buổi { iso: "YYYY-MM-DD", open: true/false }.
     Thêm nguồn mới: thêm một mục vào LIVE, rồi đặt `live: <tên>` cho sự kiện trong _data/events.yml. */
  var LIVE = {
    dragbrunch: {
      url: "https://script.google.com/macros/s/AKfycbxFRpS-6EYa1KXFCIzGk5kS311b3jS5J7nF-qTgAx2E_TYsQDW8LJoiXwJQ5S34orVvpw/exec?action=getAll",
      parse: function (d) {
        return (d && d.events || []).map(function (e) {
          var m = String(e.date || e.id || "").match(/\d{4}-\d{2}-\d{2}/);
          var st = String(e.status || "open").toLowerCase();
          return { iso: m ? m[0] : "", open: st === "open", visible: st === "open" || st === "coming_soon" };
        }).filter(function (s) { return s.iso && s.visible; });
      },
      emptyWhen: EN ? "Weekend brunch · see you next season" : "Brunch cuối tuần · hẹn bạn mùa tới"
    }
  };

  var DOW = EN ? ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"] : ["Chủ Nhật", "Thứ Hai", "Thứ Ba", "Thứ Tư", "Thứ Năm", "Thứ Sáu", "Thứ Bảy"];
  var todayHanoi = new Date(Date.now() + 7 * 3600e3).toISOString().slice(0, 10);

  function applyLive(card, sessions, src) {
    var q = function (r) { return card.querySelector('[data-role="' + r + '"]'); };
    var tag = q("tag"), when = q("when"), cta = q("cta");
    var next = sessions.filter(function (s) { return s.iso >= todayHanoi; })
      .sort(function (a, b) { return a.iso < b.iso ? -1 : 1; });
    if (!next.length) {
      tag.className = "ev-tag"; tag.textContent = EN ? "New dates soon" : "Lịch mới sắp mở";
      when.textContent = src.emptyWhen;
      if (cta) cta.textContent = EN ? "See details" : "Xem chi tiết";
      return;
    }
    var n = next[0], p = n.iso.split("-").map(Number);
    var open = next.some(function (s) { return s.open; });
    tag.className = "ev-tag" + (open ? " live" : "");
    tag.textContent = open ? (EN ? "Booking open" : "Đang mở đặt chỗ") : (EN ? "Booking opens soon" : "Sắp mở đặt chỗ");
    when.textContent = (EN ? "Next: " : "Buổi gần nhất: ") + DOW[new Date(p[0], p[1] - 1, p[2]).getDay()] + " " +
      p[2] + "/" + p[1] + "/" + p[0] + (next.length > 1 ? (EN ? " · " + next.length + " dates left" : " · còn " + next.length + " buổi") : "");
  }

  var groups = {};
  document.querySelectorAll(".ev[data-live]").forEach(function (card) {
    var k = card.getAttribute("data-live");
    if (LIVE[k]) (groups[k] = groups[k] || []).push(card);
  });
  Object.keys(groups).forEach(function (k) {
    if (!window.fetch) return;
    fetch(LIVE[k].url)
      .then(function (r) { return r.json(); })
      .then(function (d) {
        var sessions = LIVE[k].parse(d);
        groups[k].forEach(function (card) { applyLive(card, sessions, LIVE[k]); });
      })
      .catch(function () { /* lỗi mạng: giữ nội dung tĩnh */ });
  });

  /* ---------- 4. Đổi tiếng ----------
     Nút VI/EN trỏ sẵn sang trang tương ứng (`ban_kia` trong front matter). Đoạn này gắn thêm chỗ khách đang xem:
     - giữ ?tham-số và #vị-trí. Trang nào biết rõ hơn địa chỉ (vd menu đang đọc nhóm món nào) thì khai báo window.hnbViTri().
     - giữ chữ khách đang gõ dở: cất vào sessionStorage, trang bên kia điền lại rồi xoá.
     Trang mới chỉ cần có `ban_kia` là dùng được, không phải viết thêm gì. */
  var DIEN = "hnb_dien:";
  try { sessionStorage.setItem("hnb_lang", EN ? "en" : "vi"); } catch (e) { } // trang sự kiện mở đúng thứ tiếng này
  function oDien() {
    return [].filter.call(document.querySelectorAll("main input, main textarea, main select"), function (o) {
      return (o.id || o.name) && !/^(hidden|password|file|submit|button)$/.test(o.type) && o.tabIndex !== -1;
    });
  }
  function khoa(o) { return (o.id || o.name) + (/^(radio|checkbox)$/.test(o.type) ? "=" + o.value : ""); }
  function doiTieng(a, bam) {
    var cung = a.getAttribute("data-doi-tieng") === "cung-trang", q = new URLSearchParams(location.search);
    var o = oDien().filter(function (x) { return /^(radio|checkbox)$/.test(x.type) ? x.checked !== x.defaultChecked : x.value !== x.defaultValue && x.type !== "select-one"; });
    if (!cung) { a.target = o.length ? "_blank" : ""; return; } // trang này chưa có bản kia: đang gõ dở thì mở trang mới bên cạnh
    var u = new URL(a.href);
    q.delete("lang"); u.search = q.toString();
    u.hash = window.hnbViTri ? window.hnbViTri() : location.hash;
    a.href = u.href;
    if (bam && o.length) {
      var d = {}; o.forEach(function (x) { d[khoa(x)] = /^(radio|checkbox)$/.test(x.type) ? true : x.value; });
      try { sessionStorage.setItem(DIEN + u.pathname, JSON.stringify(d)); } catch (e) { }
    }
  }
  ["pointerdown", "focusin", "click", "auxclick"].forEach(function (ev) {
    document.addEventListener(ev, function (e) {
      var a = e.target.closest && e.target.closest("a[data-doi-tieng]");
      if (a) doiTieng(a, ev === "click" && !e.ctrlKey && !e.metaKey && !e.shiftKey);
    }, true);
  });
  document.addEventListener("DOMContentLoaded", function () { // chạy sau mọi script defer, khi các ô đã được dựng xong
    var d; try { d = JSON.parse(sessionStorage.getItem(DIEN + location.pathname)); sessionStorage.removeItem(DIEN + location.pathname); } catch (e) { }
    if (!d) return;
    oDien().forEach(function (o) {
      var v = d[khoa(o)]; if (v == null) return;
      if (v === true) o.checked = true; else o.value = v;
      o.dispatchEvent(new Event("input", { bubbles: true })); o.dispatchEvent(new Event("change", { bubbles: true }));
    });
  });
})();
