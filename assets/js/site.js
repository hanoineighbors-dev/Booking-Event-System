/* =====================================================================
   site.js: phần dùng chung cho mọi trang chính.
   1. Hiện dần các khối .rv khi cuộn tới
   2. Đổi tiếng Việt/Anh mà vẫn ở đúng chỗ đang xem (data-doi-tieng)
   Trạng thái thẻ sự kiện nằm ở su-kien.js.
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

  /* ---------- 2. Đổi tiếng ----------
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
      if (!a) return;
      doiTieng(a, ev === "click" && !e.ctrlKey && !e.metaKey && !e.shiftKey);
      if (ev === "click" && window.hnbDo) window.hnbDo("switch_language", { language: EN ? "vi" : "en" });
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
