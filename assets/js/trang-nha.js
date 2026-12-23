/* trang-nha.js: xem ảnh lớn và đo lường ở trang từng nhà. Không có file này thì bấm ảnh vẫn mở được ảnh gốc. */
(function () {
  "use strict";
  var trang = document.querySelector("[data-trang-nha]"); if (!trang) return;
  var nha = trang.getAttribute("data-nha"), em = matchMedia("(prefers-reduced-motion: reduce)");
  function doLuong(ten) { if (window.hnbDo) window.hnbDo(ten, { house_id: nha }); }
  doLuong("view_house_detail");
  trang.querySelectorAll("[data-gui-xe]").forEach(function (a) { a.addEventListener("click", function () { doLuong("click_parking_info"); }); });

  var ds = trang.querySelector("[data-album]"), hop = document.querySelector("[data-album-hop]");
  if (!ds || !hop || !hop.showModal) return;
  var a = [].slice.call(ds.querySelectorAll("a")), dai = hop.querySelector(".album-dai"), so = hop.querySelector("[data-so]"), nut = hop.querySelectorAll("[data-di]"), dang = 0, cho;
  function dung() { // chỉ dựng khi khách bấm xem ảnh
    if (dai.children.length) return;
    a.forEach(function (l, i) {
      var f = document.createElement("figure"), im = new Image(), g = l.querySelector("img"), c = document.createElement("figcaption");
      im.loading = "lazy"; im.width = g.getAttribute("width"); im.height = g.getAttribute("height"); im.alt = g.alt; im.src = l.href;
      c.textContent = l.parentNode.querySelector("p").textContent;
      f.appendChild(im); f.appendChild(c); dai.appendChild(f);
    });
  }
  function ve(i) { dang = i; so.textContent = i + 1 + " / " + a.length; nut[0].disabled = !i; nut[1].disabled = i === a.length - 1; }
  function toi(i, ngay) { i = Math.max(0, Math.min(a.length - 1, i)); dai.scrollTo({ left: i * dai.clientWidth, behavior: ngay || em.matches ? "instant" : "smooth" }); ve(i); }
  a.forEach(function (l, i) {
    l.addEventListener("click", function (e) {
      if (e.ctrlKey || e.metaKey || e.shiftKey) return;
      e.preventDefault(); dung(); window.hnbHop.mo(hop); toi(i, true); dai.focus({ preventScroll: true });
    });
  });
  nut.forEach(function (b) { b.addEventListener("click", function () { toi(dang + Number(b.getAttribute("data-di"))); }); });
  hop.addEventListener("keydown", function (e) {
    var d = e.key === "ArrowRight" ? 1 : e.key === "ArrowLeft" ? -1 : 0;
    if (d) { e.preventDefault(); toi(dang + d); }
  });
  dai.addEventListener("scroll", function () { clearTimeout(cho); cho = setTimeout(function () { ve(Math.round(dai.scrollLeft / dai.clientWidth)); }, 90); }, { passive: true });
  addEventListener("resize", function () { if (hop.open) toi(dang, true); });
  // vuốt tay thì cuộn mượt theo ngón; bấm vào khoảng tối quanh ảnh thì đóng
  dai.addEventListener("click", function (e) { if (e.target.tagName !== "IMG") window.hnbHop.dong(hop); });
})();
