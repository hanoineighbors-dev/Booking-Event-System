/* hop.js: mở và đóng các hộp thoại <dialog> sao cho nút Back của điện thoại đóng hộp thay vì rời trang.
   window.hnbHop.mo(hop, { url: "#...", san: true })
     url: địa chỉ đặt lên thanh địa chỉ khi hộp mở (không bắt buộc) · san: địa chỉ đã có sẵn (khách vào thẳng bằng link), không thêm bước lịch sử
     ve: địa chỉ trả lại khi đóng một hộp mở bằng `san`
   window.hnbHop.dong(hop) · nút có [data-dong] trong hộp, phím Esc, bấm ra ngoài cũng đóng.
   Đóng xong trang ở đúng chỗ khách đang đọc, con trỏ bàn phím về lại nút đã bấm. Hộp phát sự kiện `hnb:dong`. */
(function () {
  "use strict";
  var lui = null, dang = null; // { hop, them, ve, nut, y }
  function that(d) { // đóng thật, không đụng tới lịch sử
    dang = null;
    document.documentElement.classList.remove("co-hop"); document.body.style.paddingRight = "";
    if (d.hop.open) d.hop.close();
    if (Math.abs(scrollY - d.y) > 1) scrollTo({ top: d.y, behavior: "instant" });
    if (d.nut && document.contains(d.nut)) d.nut.focus({ preventScroll: true });
    d.hop.dispatchEvent(new Event("hnb:dong"));
  }
  function mo(hop, o) {
    o = o || {};
    if (dang) that(dang);
    if (!hop.hnbSan) {
      hop.hnbSan = true;
      hop.addEventListener("cancel", function (e) { e.preventDefault(); dong(hop); });
      hop.addEventListener("click", function (e) { if (e.target === hop || e.target.closest("[data-dong]")) dong(hop); });
      hop.addEventListener("close", function () { if (dang && dang.hop === hop) dong(hop); }); // trình duyệt tự đóng (Esc hai lần)
    }
    dang = { hop: hop, them: !o.san, ve: o.ve, nut: document.activeElement, y: scrollY };
    if (!o.san) try { history.pushState({ hnbHop: 1 }, "", o.url || location.href); } catch (e) { dang.them = false; }
    var thanh = innerWidth - document.documentElement.clientWidth; // chỗ thanh cuộn vừa mất, bù lại để trang không xê dịch
    document.documentElement.classList.add("co-hop"); if (thanh > 0) document.body.style.paddingRight = thanh + "px";
    hop.showModal();
  }
  function dong(hop) {
    var d = dang; if (!d || d.hop !== hop) return;
    if (d.them) { that(d); lui = d; history.back(); return; }
    if (d.ve) try { history.replaceState(null, "", d.ve); } catch (e) { }
    that(d);
  }
  addEventListener("popstate", function (e) { // e.hnbHop: bước lùi này chỉ là đóng hộp, các file khác đừng cuộn trang
    var d = dang || lui; lui = null; if (!d) return;
    e.hnbHop = true; e.hnbY = d.y;
    if (dang) that(dang);
  });
  window.hnbHop = { mo: mo, dong: dong, get dang() { return dang && dang.hop; } };
})();
