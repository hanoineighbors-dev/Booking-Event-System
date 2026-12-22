/* nha.js: nút qua lại và số thứ tự cho dải ảnh từng nhà ở trang chủ.
   Không có file này thì dải ảnh vẫn vuốt ngang được. */
(function () {
  "use strict";
  var em = window.matchMedia("(prefers-reduced-motion: reduce)");
  document.querySelectorAll("[data-shots]").forEach(function (box) {
    var row = box.querySelector(".shots-row"), nav = box.querySelector(".shots-nav");
    var li = row.children, so = nav.querySelector("[data-so]"), nut = nav.querySelectorAll("button");
    var dang = 0, cho;
    function buoc() { return li.length > 1 ? li[1].offsetLeft - li[0].offsetLeft : 1; }
    function ve() {
      dang = Math.min(li.length - 1, Math.max(0, Math.round(row.scrollLeft / buoc())));
      so.textContent = (dang + 1) + " / " + li.length;
      nut[0].disabled = dang === 0;
      nut[1].disabled = dang === li.length - 1;
    }
    nut.forEach(function (b) {
      b.addEventListener("click", function () {
        var toi = Math.min(li.length - 1, Math.max(0, dang + Number(b.getAttribute("data-di"))));
        row.scrollTo({ left: toi * buoc(), behavior: em.matches ? "auto" : "smooth" });
      });
    });
    row.addEventListener("scroll", function () { clearTimeout(cho); cho = setTimeout(ve, 60); }, { passive: true });
    nav.hidden = li.length < 2;
    ve();
  });
})();
