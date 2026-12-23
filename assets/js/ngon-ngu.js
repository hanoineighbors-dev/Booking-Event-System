/* =====================================================================
   ngon-ngu.js: đổi tiếng Việt/Anh ngay trên trang sự kiện, không tải lại trang.

   Cách dùng cho một trang sự kiện mới:
   1. Trong HTML, chữ tiếng Việt để nguyên và gắn khoá:  <p data-i18n="chao">Chào bạn</p>
      Thuộc tính:                                         <img alt="..." data-i18n-attr="alt:anhBia">
      Nút đổi tiếng:                                      <button type="button" data-lang-btn>EN</button>
      Khối chỉ hiện ở một thứ tiếng:                      data-chi="en" hoặc data-chi="vi"
   2. Trong js/chu.js của sự kiện:
      window.EV_CHU = { trang: { chao: "Hello" }, vi: { cau: "..." }, en: { cau: "..." } }
        trang: bản tiếng Anh của HTML · vi, en: câu do JavaScript hiện ra, dùng bằng HNB.t("cau", {bien: 1})
   3. Đổi tiếng xong trang phát sự kiện "hnb:lang" để phần nào tự dựng HTML thì dựng lại.

   Thứ tiếng: ?lang=en trên địa chỉ, rồi tới thứ tiếng khách đang đọc ở trang trước (sessionStorage), cuối cùng là tiếng Việt.
   Test kiểm tra hai thứ tiếng đủ khoá như nhau: node test/chu.test.js
   ===================================================================== */
(function () {
  "use strict";
  var HNB = window.HNB = window.HNB || {}, root = document.documentElement, KEY = "hnb_lang";
  var ev = window.EV_CHU || { trang: {}, vi: {}, en: {} }, words = { vi: Object.assign({}, ev.vi), en: Object.assign({}, ev.en) }, goc = null;

  // module dùng chung thêm câu của mình; câu riêng của sự kiện (chu.js) được ưu tiên
  HNB.addText = function (x) { ["vi", "en"].forEach(function (l) { words[l] = Object.assign({}, x[l], words[l]); }); };
  HNB.t = function (k, v) {
    var s = words[HNB.lang][k]; if (s == null) s = words.vi[k]; if (s == null) return k;
    if (typeof s === "function") return s(v || {});
    return s.replace(/\{(\w+)\}/g, function (m, n) { return v && v[n] != null ? v[n] : m; });
  };

  function pick() {
    var q = new URLSearchParams(location.search).get("lang"), s = null;
    try { s = sessionStorage.getItem(KEY); } catch (e) { }
    return q === "en" || q === "vi" ? q : s === "en" ? "en" : "vi";
  }
  function url() { // địa chỉ mang theo thứ tiếng, để tải lại hoặc gửi cho bạn vẫn đúng tiếng
    try {
      var u = new URL(location.href);
      if (HNB.lang === "en") u.searchParams.set("lang", "en"); else u.searchParams.delete("lang");
      if (u.href !== location.href) history.replaceState(history.state, "", u.href);
    } catch (e) { }
  }
  function apply() {
    var en = HNB.lang === "en", T = ev.trang || {};
    if (!goc) { // cất bản tiếng Việt có sẵn trong HTML
      goc = { title: document.title, html: [], attr: [] };
      document.querySelectorAll("[data-i18n]").forEach(function (e) { goc.html.push([e, e.getAttribute("data-i18n"), e.innerHTML]); });
      document.querySelectorAll("[data-i18n-attr]").forEach(function (e) {
        e.getAttribute("data-i18n-attr").split(",").forEach(function (p) { p = p.split(":"); goc.attr.push([e, p[0].trim(), p[1].trim(), e.getAttribute(p[0].trim()) || ""]); });
      });
    }
    root.lang = HNB.lang;
    document.title = en && T.title ? T.title : goc.title;
    goc.html.forEach(function (x) { x[0].innerHTML = en && T[x[1]] != null ? T[x[1]] : x[2]; });
    goc.attr.forEach(function (x) { x[0].setAttribute(x[1], en && T[x[2]] != null ? T[x[2]] : x[3]); });
    document.querySelectorAll("[data-chi]").forEach(function (e) { e.hidden = e.getAttribute("data-chi") !== HNB.lang; });
    document.querySelectorAll("[data-lang-btn]").forEach(function (b) {
      b.textContent = en ? "VI" : "EN"; b.lang = en ? "vi" : "en"; b.setAttribute("aria-label", en ? "VI, xem bản tiếng Việt" : "EN, read in English");
    });
  }
  HNB.setLang = function (l) {
    l = l === "en" ? "en" : "vi"; if (l === HNB.lang) return;
    HNB.lang = l; try { sessionStorage.setItem(KEY, l); } catch (e) { }
    apply(); url();
    document.dispatchEvent(new CustomEvent("hnb:lang", { detail: l }));
    if (HNB.track) HNB.track("switch_language", { language: l });
  };
  HNB.lang = pick(); try { sessionStorage.setItem(KEY, HNB.lang); } catch (e) { }
  apply(); url();
  document.addEventListener("click", function (e) { if (e.target.closest && e.target.closest("[data-lang-btn]")) HNB.setLang(HNB.lang === "en" ? "vi" : "en"); });
})();
