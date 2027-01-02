/* Ô "Báo mình khi có đêm mới": gửi vào Google Form của Nhà, câu trả lời tự về Sheet
   "Báo mình khi có đêm mới (website) (Câu trả lời)".
   Cách gắn: <section class="bao-minh" data-bao-minh="Tên trang"></section> + bao-minh.css + file này.
     data-khi-dong="#id"   phần tử báo hết vé hoặc đóng bán. Khi nó hiện ra, ô này nhảy lên ngay dưới mục đặt vé.
     data-slug="..."       mã sự kiện (_data/events.yml), chỉ dùng cho đo lường.
   Khách đã điền tên, email ở form đặt vé (#bName, #bEmail) thì ô này điền sẵn giúp. */
(function () {
  "use strict";
  var FORM = "https://docs.google.com/forms/d/e/1FAIpQLSd8a49ubjPY6mTkkZNL2rqcIkY5_kbkJQwaYM1Qfg1tG1TS_A/formResponse";
  var O = { ten: "entry.1987563322", lienhe: "entry.1078040477", trang: "entry.1515773465", dongy: "entry.558008220" };
  var CHU = { en: {
    h: "Tell me about the next one",
    p: "Leave your email or phone number. When we open a new night, you hear from us first.",
    ten: "Your name", lienhe: "Email or phone number", nut: "Keep me posted", gui: "Sending...",
    dongy: "By tapping the button, you agree that Hanoi Neighbors keeps these details to message you about new events only. To stop, just reply to any message.",
    loiTen: "What should we call you?", loiLh: "Please check your email or phone number.",
    loi: "That did not go through. Please try again, or message us on Messenger.",
    xong: "Got it, {ten}.", xong2: "We will message you when the next night opens."
  }, vi: {
    h: "Báo mình khi có đêm mới",
    p: "Bạn để lại số điện thoại hoặc email. Mở bán đêm mới, chúng mình nhắn bạn trước.",
    ten: "Tên bạn", lienhe: "Số điện thoại hoặc email", nut: "Báo mình nhé", gui: "Đang gửi...",
    dongy: "Bấm nút là bạn đồng ý cho Hanoi Neighbors giữ thông tin này để nhắn về sự kiện mới, không dùng vào việc khác. Muốn thôi nhận, bạn chỉ cần trả lời tin nhắn.",
    loiTen: "Chúng mình gọi bạn là gì nhỉ?", loiLh: "Bạn xem lại số điện thoại hoặc email giúp mình nhé.",
    loi: "Chưa gửi được. Bạn thử lại, hoặc nhắn cho Xóm qua Messenger nhé.",
    xong: "Nhà nhớ rồi nhé, {ten}.", xong2: "Có đêm mới, chúng mình nhắn bạn trước."
  } };
  function T(k) { return CHU[document.documentElement.lang === "en" ? "en" : "vi"][k]; }

  function hopLe(v) {
    if (v.indexOf("@") > -1) return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v);
    var so = v.replace(/\D/g, "");
    return /^[+\d\s().-]+$/.test(v) && so.length >= 9 && so.length <= 15;
  }

  document.querySelectorAll("[data-bao-minh]").forEach(function (box, i) {
    var id = "bm" + i, quanTam = "";
    box.setAttribute("aria-labelledby", id + "h");
    box.innerHTML =
      '<div class="bm-in"><div class="bm-text"><h2 id="' + id + 'h">' + T("h") + "</h2><p>" + T("p") + "</p></div>" +
      '<form novalidate><div class="bm-row">' +
      '<div class="bm-f"><label for="' + id + 't">' + T("ten") + '</label><input id="' + id + 't" autocomplete="name" maxlength="80" aria-describedby="' + id + 'te"><p class="bm-err" id="' + id + 'te"></p></div>' +
      '<div class="bm-f"><label for="' + id + 'l">' + T("lienhe") + '</label><input id="' + id + 'l" autocomplete="email" autocapitalize="off" spellcheck="false" maxlength="120" aria-describedby="' + id + 'le"><p class="bm-err" id="' + id + 'le"></p></div>' +
      '</div><input class="bm-bay" tabindex="-1" autocomplete="off" aria-hidden="true">' +
      '<button type="submit">' + T("nut") + '</button><p class="bm-err bm-loi" role="alert"></p><p class="bm-fine">' + T("dongy") + "</p></form>" +
      '<div class="bm-done" role="status" tabindex="-1" hidden></div></div>';

    var form = box.querySelector("form"), ten = box.querySelector("#" + id + "t"), lh = box.querySelector("#" + id + "l");
    var nut = form.querySelector("button"), loi = form.querySelector(".bm-loi"), done = box.querySelector(".bm-done");

    // điền sẵn từ form đặt vé, chỉ khi khách chạm vào ô này và ô còn trống
    form.addEventListener("focusin", function () {
      var n = document.getElementById("bName"), e = document.getElementById("bEmail");
      if (n && n.value && !ten.value) ten.value = n.value.trim();
      if (e && e.value && !lh.value) lh.value = e.value.trim();
    });
    function bao(o, msg) { o.setAttribute("aria-invalid", msg ? "true" : "false"); document.getElementById(o.getAttribute("aria-describedby")).textContent = msg || ""; }
    [ten, lh].forEach(function (o) { o.addEventListener("input", function () { bao(o, ""); loi.textContent = ""; }); });

    form.addEventListener("submit", function (e) {
      e.preventDefault();
      var t = ten.value.trim(), l = lh.value.trim();
      bao(ten, t ? "" : T("loiTen")); bao(lh, hopLe(l) ? "" : T("loiLh"));
      if (!t) { ten.focus(); return; }
      if (!hopLe(l)) { lh.focus(); return; }
      function xong() {
        done.innerHTML = "<b></b><span></span>";
        done.firstChild.textContent = T("xong").replace("{ten}", t); done.lastChild.textContent = T("xong2");
        form.hidden = true; box.querySelector(".bm-text").hidden = true; done.hidden = false; done.focus({ preventScroll: true });
      }
      if (form.querySelector(".bm-bay").value) { xong(); return; }
      var d = new URLSearchParams();
      d.append(O.ten, t); d.append(O.lienhe, l); d.append(O.trang, (box.getAttribute("data-bao-minh") + (quanTam ? " · quan tâm: " + quanTam : "")).slice(0, 200)); d.append(O.dongy, T("dongy"));
      nut.disabled = true; nut.textContent = T("gui"); loi.textContent = "";
      fetch(FORM, { method: "POST", mode: "no-cors", body: d })
        .then(function () { xong(); document.dispatchEvent(new CustomEvent("hnb:bao-minh", { detail: box.getAttribute("data-slug") || "" })); }, function () { loi.textContent = T("loi"); })
        .then(function () { nut.disabled = false; nut.textContent = T("nut"); });
    });

    // trang sự kiện đổi tiếng tại chỗ: thay chữ, giữ nguyên những gì khách đã gõ
    document.addEventListener("hnb:lang", function () {
      box.querySelector("h2").textContent = T("h"); box.querySelector(".bm-text p").textContent = T("p");
      form.querySelector('label[for="' + ten.id + '"]').textContent = T("ten"); form.querySelector('label[for="' + lh.id + '"]').textContent = T("lienhe");
      nut.textContent = T(nut.disabled ? "gui" : "nut"); form.querySelector(".bm-fine").textContent = T("dongy"); bao(ten, ""); bao(lh, ""); loi.textContent = "";
      if (!done.hidden) { done.firstChild.textContent = T("xong").replace("{ten}", ten.value.trim()); done.lastChild.textContent = T("xong2"); }
    });
    // khách bấm "Báo mình" từ thẻ của một sự kiện: ghi lại sự kiện đó cùng câu trả lời
    box.hnbQuanTam = function (ten, slug, cau) {
      quanTam = ten; box.setAttribute("data-slug", slug);
      var p = box.querySelector(".bm-qt") || document.createElement("p"); p.className = "bm-qt"; p.textContent = cau; box.querySelector(".bm-text").appendChild(p);
    };

    // hết vé hoặc đóng bán: đưa ô này lên ngay dưới mục đặt vé
    var dong = box.getAttribute("data-khi-dong"), el = dong && document.querySelector(dong), muc = document.getElementById("ve");
    if (el && muc) {
      var len = function () { if (!el.hidden && muc.nextElementSibling !== box) muc.after(box); };
      new MutationObserver(len).observe(el, { attributes: true, attributeFilter: ["hidden"] });
      len();
    }
  });
})();
