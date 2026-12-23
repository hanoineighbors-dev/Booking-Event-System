/* chon-dip.js: chọn căn nhà theo dịp ở trang chủ (khung _includes/chon-dip.html, dữ liệu _data/nhu_cau.yml).
   Không có file này thì phần chọn vẫn chạy bằng CSS. File này đọc kết quả cho trình đọc màn hình, đưa gợi ý vào tầm mắt và đo lường. */
(function () {
  "use strict";
  var form = document.querySelector("[data-dip]");
  if (!form) return;
  var doc = form.querySelector("[data-doc]"), em = matchMedia("(prefers-reduced-motion: reduce)");
  function muc() { var o = form.querySelector("input:checked"); return o && o.closest(".dip-muc"); }
  function ve() {
    var m = muc();
    form.querySelectorAll(".dip-muc").forEach(function (x) { x.classList.toggle("chon", x === m); }); // trình duyệt cũ chưa hiểu :has()
    return m;
  }
  form.addEventListener("change", function () {
    var m = ve(); if (!m) return;
    var kq = m.querySelector(".dip-kq"), nha = kq.getAttribute("data-nha"), id = m.getAttribute("data-id");
    doc.textContent = kq.querySelector(".dip-goi").textContent + " " + kq.querySelector("h3").textContent + ". " + kq.querySelector(".dip-vi").textContent;
    if (window.hnbDo) { window.hnbDo("select_visit_mood", { mood_id: id }); window.hnbDo("view_recommended_house", { mood_id: id, house_id: nha }); }
    requestAnimationFrame(function () {
      var r = kq.getBoundingClientRect();
      if (r.bottom > innerHeight) window.scrollBy({ top: Math.min(r.bottom - innerHeight + 20, form.getBoundingClientRect().top - 16), behavior: em.matches ? "auto" : "smooth" });
    });
  });
  form.addEventListener("reset", function () {
    setTimeout(function () { ve(); doc.textContent = ""; var i = form.querySelector("input"); if (i) i.focus({ preventScroll: true }); });
  });
  ve(); // Back về trang chủ: trình duyệt có thể giữ lựa chọn cũ
})();
