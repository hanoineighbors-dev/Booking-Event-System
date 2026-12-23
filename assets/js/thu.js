/* Trang viết thư (/thu/, /en/letter/).
   Ba bước: viết thư -> gấp vào phong bì -> bỏ vào hòm thư trước cửa. Thư chỉ được gửi đi khi khách bỏ vào hòm.
   Gửi vào Google Form "Thư gửi Nhà (website)", địa chỉ và mã câu hỏi nằm ngay trên <form> trong _includes/trang-thu.html.
   Có thu_api trong _config.yml thì thư đi qua thu/backend/Code.gs (vẫn vào chính Form đó) và trang biết chắc Nhà đã nhận.
   Mở trang với ?house=tt | nt | hc thì con tem của nhà đó được chọn sẵn (dùng cho mã QR ở quán). Link cũ ?nha=warm-hands | big-hug | sincerely vẫn chạy. */
(function () {
  "use strict";
  var thu = document.querySelector("[data-thu]");
  if (!thu) return;
  var $ = function (s) { return thu.querySelector(s); };
  var T = JSON.parse($("[data-chu]").textContent), en = document.documentElement.lang === "en";
  var form = $("form.giay"), chu = $("#thuNoiDung"), ten = $("#thuTen"), lh = $("#thuLienHe"), pb = $(".phong-bi"), cho = $(".cho-thu");
  var nutBo = $("[data-bo]"), chuBo = nutBo.textContent;
  var tinh = matchMedia("(prefers-reduced-motion: reduce)").matches || !pb.animate;
  var ban = false; // đang chạy chuyển động hoặc đang gửi

  /* ---------- Chuẩn bị ---------- */
  var nay = new Date();
  $("[data-ngay]").textContent = T.ngay.replace("{d}", nay.getDate()).replace("{m}", nay.getMonth() + 1).replace("{y}", nay.getFullYear())
    .replace("{t}", en ? nay.toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" }) : "");

  function gian() { chu.style.height = "auto"; chu.style.height = Math.ceil(chu.scrollHeight / 36) * 36 + "px"; }
  chu.addEventListener("input", function () { gian(); loi("loiThu", ""); });
  lh.addEventListener("input", function () { loi("loiLh", ""); });

  function nha() { return form.querySelector("[data-nha]:checked"); }
  function datNha() {
    var o = nha(); if (!o) return;
    var so = o.dataset.pho.split(" ")[0];
    $("#cNha").textContent = o.dataset.pho;
    $("[data-pb-den]").textContent = (T.nha + " " + o.dataset.ten).trim();
    $("[data-pb-pho]").textContent = o.dataset.pho + (en ? ", Hanoi" : ", Hà Nội");
    $(".pb-tem img").src = o.parentNode.querySelector("img").src; $(".pb-tem b").textContent = so;
    loi("loiTem", "");
  }
  form.addEventListener("change", datNha);
  var q = new URLSearchParams(location.search), san = q.get("house") || q.get("nha"), oSan = san && /^[a-z-]+$/.test(san) && form.querySelector('[data-ma="' + san + '"],[data-nha="' + san + '"]');
  if (oSan) oSan.checked = true;
  datNha(); gian();

  function loi(id, t) { document.getElementById(id).textContent = t; }
  function hopLe(v) {
    if (!v) return true;
    if (v.indexOf("@") > -1) return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v);
    var so = v.replace(/\D/g, "");
    return /^[+\d\s().-]+$/.test(v) && so.length >= 9 && so.length <= 15;
  }

  /* ---------- Đổi bước ---------- */
  function buoc(b) {
    thu.querySelectorAll("[data-buoc]").forEach(function (e) { e.hidden = e.dataset.buoc !== b; });
    thu.classList.toggle("ra-cua", b !== "viet");
    window.scrollTo({ top: 0, behavior: "instant" });
  }
  function xemH2(b) { $('[data-buoc="' + b + '"] h2').focus({ preventScroll: true }); }
  function datPb() { // đặt phong bì đúng chỗ trống trong tay khách
    var a = cho.getBoundingClientRect(), g = thu.getBoundingClientRect();
    pb.style.left = a.left - g.left + "px"; pb.style.top = a.top - g.top + "px";
  }
  function chay(el, frames, ms, easing, delay) {
    return el.animate(frames, { duration: ms, easing: easing || "cubic-bezier(.45,.05,.3,1)", delay: delay || 0, fill: "both" });
  }
  function xong(a) { return a.finished; }

  /* ---------- Bước 1 -> 2: gấp thư ---------- */
  form.addEventListener("submit", function (e) {
    e.preventDefault();
    if (ban) return;
    var coNha = nha(), coChu = chu.value.trim(), coLh = hopLe(lh.value.trim());
    loi("loiTem", coNha ? "" : T.loi_tem); loi("loiThu", coChu ? "" : T.loi_thu); loi("loiLh", coLh ? "" : T.loi_lh);
    if (!coNha) { form.querySelector("[data-nha]").focus(); return; }
    if (!coChu) { chu.focus(); return; }
    if (!coLh) { lh.focus(); return; }
    $("[data-pb-tu]").textContent = ten.value.trim() || T.hang_xom;
    loi("loiGui", "");
    gapThu();
  });

  function banSao() { // chép lá thư thành ảnh tĩnh để gấp
    var c = form.cloneNode(true), g = form.querySelectorAll("textarea,input");
    c.querySelectorAll("textarea,input").forEach(function (x, i) { x.value = g[i].value; x.checked = g[i].checked; x.removeAttribute("name"); });
    c.querySelectorAll("[id]").forEach(function (x) { x.removeAttribute("id"); });
    return c;
  }

  function gapThu() {
    if (tinh) { buoc("gui"); pb.hidden = false; datPb(); matTruoc(true); xemH2("gui"); return; }
    ban = true;
    var r = form.getBoundingClientRect(), h3 = r.height / 3;
    var gap = document.createElement("div"); gap.className = "gap"; gap.setAttribute("aria-hidden", "true"); gap.inert = true;
    gap.style.cssText = "width:" + r.width + "px;height:" + r.height + "px";
    var trong = document.createElement("div"); trong.className = "gap-in"; gap.appendChild(trong);
    var m = [1, 0, 2].map(function (i) { // mảnh giữa nằm dưới, rồi mảnh trên, mảnh dưới
      var d = document.createElement("div"), t = document.createElement("div"), l = document.createElement("div"), b = banSao();
      d.className = "gap-m"; t.className = "gap-t"; l.className = "gap-l";
      d.style.cssText = "top:" + i * h3 + "px;height:" + (h3 + (i < 2 ? 2 : 0)) + "px;transform-origin:50% " + (i === 0 ? "100%" : "0");
      b.style.cssText = "top:" + -i * h3 + "px;width:" + r.width + "px;height:" + r.height + "px";
      t.appendChild(b); d.appendChild(t); d.appendChild(l); trong.appendChild(d);
      return d;
    });
    thu.appendChild(gap); thu.classList.add("dang-gap");
    buoc("gui"); pb.hidden = false; datPb(); matTruoc(false);

    // phong bì mở nắp chờ sẵn, thư gấp xong nằm ngay trên miệng phong bì
    var giua = pb.getBoundingClientRect(), rong = giua.width - 24, cao = giua.height - 22, s = rong / r.width, sy = cao / h3;
    var lom = Math.min(1, innerHeight * .8 / r.height, 1), gx = (innerWidth - r.width * lom) / 2, gy = Math.max(10, (innerHeight - r.height * lom) / 2);
    var thuNho = document.createElement("div"); thuNho.className = "pb-thu"; thuNho.style.visibility = "hidden"; pb.insertBefore(thuNho, $(".pb-truoc"));
    var len = -giua.height * .86;
    var nap = $(".pb-nap"); nap.style.transform = "rotateX(180deg)";
    chay(pb, [{ opacity: 0, transform: "translateY(80px)" }, { opacity: 1, transform: "none" }], 600, "ease-out", 900);

    chay(gap, [{ transform: "translate(" + r.left + "px," + r.top + "px) scale(1)" }, { transform: "translate(" + gx + "px," + gy + "px) scale(" + lom + ")" }], 450);
    chay(m[2], [{ transform: "rotateX(0)" }, { transform: "rotateX(179.5deg) translateZ(-1px)" }], 620, null, 380);
    xong(chay(m[1], [{ transform: "rotateX(0)" }, { transform: "rotateX(-179deg) translateZ(-2px)" }], 620, null, 880)).then(function () {
      // chỉ còn mảnh giữa: đưa nó lên trên miệng phong bì
      var x = giua.left + 12, y = giua.top + 12 + len;
      return xong(chay(gap, [{ transform: "translate(" + gx + "px," + gy + "px) scale(" + lom + ")" }, { transform: "translate(" + x + "px," + (y - h3 * sy) + "px) scale(" + s + "," + sy + ")" }], 560));
    }).then(function () {
      thuNho.style.visibility = ""; gap.remove();
      return xong(chay(thuNho, [{ transform: "translateY(" + len + "px)" }, { transform: "none" }], 520));
    }).then(function () {
      nap.style.zIndex = 4;
      return xong(chay(nap, [{ transform: "rotateX(180deg)" }, { transform: "rotateX(0)" }], 380));
    }).then(function () {
      return xong(chay(pb, [{ transform: "rotateY(0)" }, { transform: "rotateY(90deg)" }], 220, "ease-in", 160));
    }).then(function () {
      thuNho.remove(); huyChay(nap); nap.style.cssText = ""; matTruoc(true);
      return xong(chay(pb, [{ transform: "rotateY(-90deg)" }, { transform: "rotateY(0)" }], 260, "ease-out"));
    }).then(function () { huyChay(pb); thu.classList.remove("dang-gap"); pb.classList.add("cho"); ban = false; xemH2("gui"); });
  }
  function matTruoc(co) { $(".pb-mat").style.visibility = co ? "" : "hidden"; }
  function huyChay(el) { el.getAnimations().forEach(function (a) { if (!(window.CSSAnimation && a instanceof CSSAnimation)) a.cancel(); }); }

  $("[data-viet-tiep]").addEventListener("click", function () {
    if (ban) return;
    pb.hidden = true; pb.classList.remove("cho"); pb.style.transform = "";
    buoc("viet"); gian(); chu.focus();
  });
  addEventListener("resize", function () { if (!pb.hidden && !ban) datPb(); });

  /* ---------- Cầm phong bì kéo tới hòm ---------- */
  var keo = null;
  function gocKhe() { return $("#cKhe").getBoundingClientRect(); }
  pb.addEventListener("pointerdown", function (e) {
    if (ban || e.button) return;
    keo = { x: e.clientX, y: e.clientY, dx: 0, dy: 0 };
    pb.setPointerCapture(e.pointerId); pb.classList.remove("cho");
  });
  pb.addEventListener("pointermove", function (e) {
    if (!keo) return;
    keo.dx = e.clientX - keo.x; keo.dy = e.clientY - keo.y;
    pb.style.transform = "translate(" + keo.dx + "px," + keo.dy + "px) rotate(" + Math.max(-7, Math.min(7, keo.dx / 40)) + "deg)";
    thu.classList.toggle("mo-nap", ganHom());
  });
  function ganHom() {
    var a = pb.getBoundingClientRect(), h = $("#cHomThu").getBoundingClientRect();
    return a.left < h.right && a.right > h.left && a.top < h.bottom && a.bottom > h.top - 40;
  }
  function tha() {
    if (!keo) return;
    var k = keo; keo = null;
    if (ganHom()) { bo(); return; }
    thu.classList.remove("mo-nap"); pb.style.transform = "";
    if (!tinh && (k.dx || k.dy)) xong(chay(pb, [{ transform: "translate(" + k.dx + "px," + k.dy + "px)" }, { transform: "none" }], 420, "cubic-bezier(.3,1.4,.5,1)")).then(function () { huyChay(pb); });
    pb.classList.add("cho");
  }
  pb.addEventListener("pointerup", tha);
  pb.addEventListener("pointercancel", tha);

  /* ---------- Bước 2 -> 3: bỏ thư vào hòm ---------- */
  nutBo.addEventListener("click", bo);

  // Trả về true khi Nhà báo đã nhận, false khi chỉ biết là thư đã rời máy (gửi thẳng vào Google Form thì trình duyệt không đọc được câu trả lời)
  var ma = ""; // mỗi lá thư một mã: gửi lại vì mạng rớt thì Nhà vẫn chỉ nhận một lá
  function gui() {
    if (form.querySelector(".bay").value) return Promise.resolve(false);
    var api = form.dataset.api, o = {}, d = new URLSearchParams(), dung = window.AbortController ? new AbortController() : null;
    new FormData(form).forEach(function (v, k) { v = String(v).trim(); if (k.indexOf("entry.") === 0 && v) { d.append(k, v); o[k.slice(6)] = v; } });
    if (!ma) { var b = new Uint8Array(16); crypto.getRandomValues(b); ma = [].map.call(b, function (x) { return ("0" + x.toString(16)).slice(-2); }).join(""); }
    var hen = setTimeout(function () { if (dung) dung.abort(); }, 25000), lua = { method: "POST", signal: dung ? dung.signal : undefined };
    if (api) lua.body = JSON.stringify({ key: ma, o: o }); else { lua.mode = "no-cors"; lua.body = d; }
    return fetch(api || form.action, lua).then(function (r) {
      if (!api) return false;
      return r.json().then(function (x) { if (!x || !x.ok) throw new Error("khong nhan"); return true; });
    }).then(function (x) { clearTimeout(hen); return x; }, function (e) { clearTimeout(hen); throw e; });
  }

  function bo() {
    if (ban) return;
    ban = true; loi("loiGui", ""); nutBo.disabled = true; thu.classList.add("dang-bo"); nutBo.textContent = T.dang_gui;
    pb.classList.remove("cho"); thu.classList.add("mo-nap");
    var tu = pb.style.transform || "none"; pb.style.transform = "";
    var a = pb.getBoundingClientRect(), k = gocKhe(), s = k.width * .94 / a.width;
    var x = k.left + (k.width - a.width * s) / 2 - a.left, y = k.top + k.height * .6 - a.height * s - a.top;
    var tren = "translate(" + x + "px," + y + "px) scale(" + s + ")", trong = "translate(" + x + "px," + (y + a.height * s) + "px) scale(" + s + ")";
    pb.style.transformOrigin = "0 0";
    var bay = tinh ? Promise.resolve() : xong(chay(pb, [{ transform: tu }, { transform: tren }], 700));

    var chac = false;
    Promise.all([gui(), bay]).then(function (kq) {
      chac = kq[0]; ma = "";
      if (tinh) return;
      return xong(chay(pb, [{ transform: tren, clipPath: "inset(-30px -30px 0 -30px)" }, { transform: trong, clipPath: "inset(-30px -30px 100% -30px)" }], 650, "ease-in"));
    }).then(function () {
      pb.hidden = true; thu.classList.remove("mo-nap");
      var t = ten.value.trim(), l = lh.value.trim();
      var cg = form.querySelector(".hom-ay input:checked"), on = cg && T.cam_on[cg.value]; // lời cảm ơn theo cảm giác khách chọn
      $("[data-xong]").textContent = on ? on + (l ? " " + T.co_lh.replace("{lh}", l) : "") : (l ? T.xong_co : T.xong_khong).replace("{ten}", t || T.ban).replace("{lh}", l);
      if (chac && window.hnbDo) window.hnbDo("submit_feedback_letter", { house_id: nha().dataset.nha });
      if (!tinh) $("#cHomThu").animate([{ translate: "0 0" }, { translate: "0 5px" }, { translate: "0 -2px" }, { translate: "0 0" }], { duration: 380, delay: 120 });
      thu.classList.add("sang");
      document.dispatchEvent(new Event("hnb:thu"));
      return new Promise(function (r) { setTimeout(r, tinh ? 0 : 700); });
    }).then(function () { form.reset(); gian(); buoc("xong"); xemH2("xong"); }, function () {
      thu.classList.remove("mo-nap"); loi("loiGui", T.loi_gui);
      if (!tinh) pb.classList.add("cho");
    }).then(function () {
      huyChay(pb); pb.style.transformOrigin = ""; if (!pb.hidden) datPb(); nutBo.disabled = false; thu.classList.remove("dang-bo"); nutBo.textContent = chuBo; ban = false;
    });
  }

  $("[data-la-khac]").addEventListener("click", function () { thu.classList.remove("sang"); buoc("viet"); form.querySelector("[data-nha]").focus({ preventScroll: true }); });
})();
