/* thiep.js: "Rủ một người bạn". Vẽ tấm bưu thiếp 1080x1350 trên máy của khách rồi gửi bằng ứng dụng khách chọn, chép chữ, hoặc tải ảnh.
   Ngày, giờ, lời nhắn không rời khỏi trang: không nằm trên địa chỉ, không vào localStorage, không gửi cho công cụ đo lường. */
(function () {
  "use strict";
  var hop = document.querySelector("[data-thiep]"), nutMo = document.querySelector("[data-thiep-mo]");
  if (!hop || !nutMo) return;
  if (!hop.showModal) { nutMo.closest("section").hidden = true; return; }
  var T = JSON.parse(hop.querySelector("[data-chu]").textContent), D = hop.dataset, en = document.documentElement.lang === "en";
  var $ = function (s) { return hop.querySelector(s); }, cv = $("canvas"), c = cv.getContext("2d");
  var loi = $("#thLoi"), ngay = $("#thNgay"), gio = $("#thGio"), bao = $("[data-bao]"), tay = $("[data-tay]"), nutGui = $("[data-gui]"), tai = $("[data-tai]");
  var anh = {}, blob = null, cho, san = false;
  function doLuong(ten) { if (window.hnbDo) window.hnbDo(ten, { house_id: D.ma }); }

  function khi() {
    var a = [];
    if (ngay.value) { var p = ngay.value.split("-").map(Number); a.push(T.tren_thiep.thu[new Date(p[0], p[1] - 1, p[2]).getDay()] + (en ? " " : ", ") + p[2] + "/" + p[1]); }
    if (gio.value) a.push(gio.value.replace(/^0/, ""));
    return a.length === 2 ? T.tren_thiep.khi.replace("{ngay}", a[0]).replace("{gio}", a[1]) : a[0] || "";
  }
  function loiNhan() { return loi.value.replace(/\s+/g, " ").trim(); }
  function chu() {
    var k = khi();
    return T.tren_thiep.chu.replace("{loi}", loiNhan() || T.tren_thiep.mac_dinh).replace("{nha}", D.ten).replace("{dia_chi}", D.dc).replace("{khi}", k ? " " + k + "." : "").replace("{link}", D.link);
  }

  /* ---------- Vẽ ---------- */
  function taiAnh(src) { return new Promise(function (r) { var i = new Image(); i.onload = function () { r(i); }; i.onerror = function () { r(null); }; i.src = src; }); }
  function che(i, x, y, w, h, cy) { // như object-fit: cover
    var s = Math.max(w / i.width, h / i.height), sw = w / s, sh = h / s;
    c.drawImage(i, (i.width - sw) / 2, (i.height - sh) * cy, sw, sh, x, y, w, h);
  }
  function dong(t, rong, toiDa) {
    var out = [], d = "";
    t.split(" ").forEach(function (w) {
      while (c.measureText(w).width > rong) { var n = w.length; while (c.measureText(w.slice(0, n)).width > rong) n--; if (d) { out.push(d); d = ""; } out.push(w.slice(0, n)); w = w.slice(n); }
      if (c.measureText((d ? d + " " : "") + w).width > rong) { out.push(d); d = w; } else d = (d ? d + " " : "") + w;
    });
    if (d) out.push(d);
    return out.length > toiDa ? null : out;
  }
  function ve() {
    var W = 1080, H = 1350, L = 72, S = '"Playfair Display", Georgia, serif', M = 'Montserrat, "Segoe UI", Arial, sans-serif';
    c.fillStyle = "#FBF7EE"; c.fillRect(0, 0, W, H);
    if (anh.nha) che(anh.nha, 40, 40, W - 80, 720, .62);
    c.textBaseline = "alphabetic"; c.fillStyle = "#1A1A18";
    var co = 58, ds; // chữ dài thì nhỏ lại cho vừa ba dòng
    do { c.font = "italic 500 " + co + "px " + S; ds = dong(loiNhan() || T.tren_thiep.mac_dinh, 700, 3); co -= 4; } while (!ds && co > 28);
    ds = ds || dong(loiNhan(), 700, 9).slice(0, 4); co += 4;
    ds.forEach(function (t, i) { c.fillText(t, L, 850 + i * co * 1.28); });
    c.strokeStyle = "#C8BFAF"; c.lineWidth = 2; c.beginPath(); c.moveTo(L, 1082); c.lineTo(W - L, 1082); c.stroke();
    c.fillStyle = "#57524A"; c.font = "500 27px " + M; c.fillText(T.tren_thiep.moi, L, 1140);
    c.fillStyle = "#1A1A18"; c.font = "500 70px " + S; c.fillText(D.ten, L, 1212);
    c.font = "500 27px " + M; c.fillStyle = "#57524A"; c.fillText(D.dc, L, 1264);
    var k = khi();
    if (k) { c.textAlign = "right"; c.fillStyle = "#A34D2C"; c.font = "italic 500 42px " + S; c.fillText(k, W - L, 1208); c.textAlign = "left"; }
    c.textAlign = "right"; c.fillStyle = "#57524A"; c.font = "500 24px " + M; c.fillText("hanoineighbors.com", W - L, 1264); c.textAlign = "left";
    if (anh.tem) tem(870, 700, 176, 220);
  }
  function tem(x, y, w, h) { // con tem răng cưa, đè lên mép ảnh như đã dán. Răng cưa đục trên một tấm riêng để không thủng ảnh bên dưới
    var o = document.createElement("canvas"), k = o.getContext("2d"), r = 6, b = 22, i;
    o.width = w; o.height = h;
    k.fillStyle = "#FBF7EE"; k.fillRect(0, 0, w, h);
    var g = c; c = k; che(anh.tem, 14, 14, w - 28, h - 28, .5); c = g;
    k.globalCompositeOperation = "destination-out"; k.beginPath();
    for (i = b / 2; i < w; i += b) [0, h].forEach(function (yy) { k.moveTo(i + r, yy); k.arc(i, yy, r, 0, 7); });
    for (i = b / 2; i < h; i += b) [0, w].forEach(function (xx) { k.moveTo(xx + r, i); k.arc(xx, i, r, 0, 7); });
    k.fill();
    c.save(); c.translate(x + w / 2, y + h / 2); c.rotate(.07);
    c.shadowColor = "rgba(60,45,25,.35)"; c.shadowBlur = 6; c.shadowOffsetY = 3;
    c.drawImage(o, -w / 2, -h / 2); c.restore();
  }
  function lam() { // vẽ rồi chuẩn bị sẵn file: nút Gửi của iPhone chỉ mở được khi file đã có từ trước lúc bấm
    ve(); blob = null;
    cv.toBlob(function (b) { blob = b; if (!b) return; if (tai.hnbUrl) URL.revokeObjectURL(tai.hnbUrl); tai.href = tai.hnbUrl = URL.createObjectURL(b); }, "image/jpeg", .9);
  }

  nutMo.addEventListener("click", function () {
    var n = new Date(); ngay.min = n.getFullYear() + "-" + ("0" + (n.getMonth() + 1)).slice(-2) + "-" + ("0" + n.getDate()).slice(-2);
    bao.textContent = ""; tay.hidden = true;
    window.hnbHop.mo(hop); doLuong("create_invitation");
    if (san) return;
    san = true; lam();
    var f = document.fonts;
    Promise.all([taiAnh(D.anh), taiAnh(D.tem), f && f.load ? Promise.all(['italic 500 58px "Playfair Display"', '500 70px "Playfair Display"', "500 27px Montserrat"].map(function (x) { return f.load(x, D.ten + "ắếộ"); })).catch(function () { }) : 0])
      .then(function (r) { anh.nha = r[0]; anh.tem = r[1]; lam(); });
  });
  [loi, ngay, gio].forEach(function (o) { o.addEventListener("input", function () { clearTimeout(cho); cho = setTimeout(lam, 120); }); });

  /* ---------- Gửi, chép, tải ---------- */
  function chep() {
    var t = chu();
    function hut() { bao.textContent = T.chep_tay; tay.value = t; tay.hidden = false; tay.focus(); tay.select(); }
    if (!navigator.clipboard) return hut();
    navigator.clipboard.writeText(t).then(function () { bao.textContent = T.da_chep; doLuong("share_invitation"); }, hut);
  }
  var guiDuoc = !!navigator.share;
  if (!guiDuoc) { nutGui.hidden = true; }
  $("form").addEventListener("submit", function (e) {
    e.preventDefault();
    if (!guiDuoc) return chep();
    var g = { text: chu() }, f = blob && window.File && new File([blob], tai.getAttribute("download"), { type: "image/jpeg" });
    if (f && navigator.canShare && navigator.canShare({ files: [f] })) g.files = [f];
    navigator.share(g).then(function () { bao.textContent = T.da_gui; doLuong("share_invitation"); }, function (x) { if (!x || x.name !== "AbortError") bao.textContent = T.loi_gui; });
  });
  $("[data-chep]").addEventListener("click", chep);
  tai.addEventListener("click", function (e) { if (!blob) { e.preventDefault(); return; } doLuong("share_invitation"); });
})();
