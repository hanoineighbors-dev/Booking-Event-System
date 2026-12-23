/* nho.js: những điều khách nhờ nhớ giúp, chỉ nằm trên máy của khách (localStorage), không gửi về đâu cả.
   Khoá `hnb_nho` = { v: 1, nha: "nt", mon: [{ h: "nt", m: "hot-chick-burger" }] }
     nha: mã căn nhà quen (`ma` trong locations.yml) · mon: món đã lưu, chỉ mã nhà và mã món. Tên và giá luôn đọc từ menu hiện tại.
   Đổi cấu trúc thì tăng v và chuyển dữ liệu cũ trong doc().
   Trình duyệt chặn localStorage: vẫn nhớ trong lúc trang đang mở (hnbNho.ben = false).

   window.hnbNho: nha() · datNha(ma|null) · mon() · coMon(h, m) · doiMon(h, m) → true khi vừa lưu · xoaHet() · ben
   Mỗi lần đổi thì phát sự kiện `hnb:nho` trên document.
   Phần HTML tự chạy: <button data-nho-nha="nt"> ở trang từng nhà, <p data-nha-quen> ở trang chủ. */
(function () {
  "use strict";
  var KHOA = "hnb_nho", TOI_DA = 60, NHA = /^(tt|nt|hc)$/, MON = /^[a-z0-9-]{1,60}$/;
  var tam = null, ben = true;
  try { localStorage.setItem(KHOA + "_thu", "1"); localStorage.removeItem(KHOA + "_thu"); } catch (e) { ben = false; }

  function doc() {
    var d = tam;
    if (ben) try { d = JSON.parse(localStorage.getItem(KHOA)); } catch (e) { d = null; }
    if (!d || d.v !== 1) return { v: 1, nha: null, mon: [] };
    return {
      v: 1, nha: NHA.test(d.nha) ? d.nha : null,
      mon: (Array.isArray(d.mon) ? d.mon : []).filter(function (x) { return x && NHA.test(x.h) && MON.test(x.m); }).slice(0, TOI_DA).map(function (x) { return { h: x.h, m: x.m }; })
    };
  }
  function ghi(d) {
    tam = d;
    if (ben) try { if (!d.nha && !d.mon.length) localStorage.removeItem(KHOA); else localStorage.setItem(KHOA, JSON.stringify(d)); } catch (e) { ben = false; }
    document.dispatchEvent(new Event("hnb:nho"));
  }
  function cho(h, m) { return function (x) { return x.h === h && x.m === m; }; }

  var N = window.hnbNho = {
    get ben() { return ben; },
    nha: function () { return doc().nha; },
    datNha: function (ma) { var d = doc(); d.nha = NHA.test(ma) ? ma : null; ghi(d); },
    mon: function () { return doc().mon; },
    coMon: function (h, m) { return doc().mon.some(cho(h, m)); },
    doiMon: function (h, m) {
      var d = doc(), co = d.mon.some(cho(h, m));
      if (co) d.mon = d.mon.filter(function (x) { return !cho(h, m)(x); });
      else if (NHA.test(h) && MON.test(m)) d.mon.unshift({ h: h, m: m });
      ghi(d); return !co;
    },
    xoaHet: function () { ghi({ v: 1, nha: null, mon: [] }); }
  };

  /* ---------- Trang từng nhà: "Nhớ căn nhà này giúp mình" ---------- */
  document.querySelectorAll("[data-nho-nha]").forEach(function (b) {
    var ma = b.getAttribute("data-nho-nha"), hop = b.closest("[data-nho-hop]"), loi = hop.querySelector("[data-nho-loi]"), o = b.closest("[data-nha]");
    function ve() {
      var co = N.nha() === ma;
      b.setAttribute("aria-pressed", String(co));
      b.querySelector("[data-chu]").textContent = b.getAttribute(co ? "data-co" : "data-chua");
      loi.hidden = !co;
    }
    b.addEventListener("click", function () {
      var co = N.nha() === ma;
      N.datNha(co ? null : ma);
      if (window.hnbDo) window.hnbDo(co ? "remove_favorite_house" : "select_favorite_house", { house_id: o.getAttribute("data-nha") });
    });
    document.addEventListener("hnb:nho", ve);
    hop.hidden = false; ve();
  });

  /* ---------- Trang chủ: lối tắt tới căn nhà quen ---------- */
  var quen = document.querySelector("[data-nha-quen]");
  if (quen) {
    var nha = N.nha(), a = nha && quen.querySelector('[data-ma="' + nha + '"]');
    if (a) { a.hidden = false; quen.hidden = false; }
  }
})();
