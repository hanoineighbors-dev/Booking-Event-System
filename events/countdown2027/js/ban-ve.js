/* Trang bán vé tại cửa (ban-ve.html). Ghi vào cùng Google Sheet với vé đặt trước, qua op door / doorList / doorIn của backend/Code.gs.
   Mã đơn do trang tự tạo trước khi thu tiền, vì nó cũng là nội dung chuyển khoản. Gửi lại cùng mã thì backend trả đúng đơn cũ, không bán hai lần. */
(function () {
  "use strict";
  var API = CD_API, $ = function (s) { return document.querySelector(s); }, esc = HNB.esc, tien = HNB.money;
  // Chỉ bán vé lẻ: giá công bố ở cửa là 450k một người, ưu đãi nhóm và Nachos chỉ dành cho đơn đặt trước.
  var LOAI = "ve", GOC = window.BAN_VE_GOC || location.origin + location.pathname.replace(/[^/]*$/, ""), CHO = 25000;
  var S = { pin: doc(sessionStorage, "cd27_pin"), ten: doc(localStorage, "cd27_staff"), tt: null, n: 1, tra: "ck", don: null, ve: null, lui: "pBan" };

  function doc(k, x) { try { return k.getItem(x) || ""; } catch (e) { return ""; } }
  function ghi(k, x, v) { try { v ? k.setItem(x, v) : k.removeItem(x); } catch (e) { } }
  function goi(op, x) {
    var han, b = Object.assign({ action: "staff", op: op, pin: S.pin, staff: S.ten }, x);
    return Promise.race([API.post(b), new Promise(function (_, no) { han = setTimeout(no, CHO); })]).then(function (r) { clearTimeout(han); return r || {}; }, function (e) { clearTimeout(han); throw e; });
  }
  function maDon() {
    var A = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789", a = crypto.getRandomValues(new Uint8Array(6)), s = "CD-";
    for (var i = 0; i < 6; i++) s += A[a[i] % 32];
    return s;
  }
  function gio(iso) { return iso ? new Date(iso).toLocaleTimeString("vi-VN", { hour: "2-digit", minute: "2-digit", hourCycle: "h23", timeZone: "Asia/Ho_Chi_Minh" }) : ""; }
  function mo(id) {
    ["pVao", "pBan", "pTra", "pVe", "pDs"].forEach(function (p) { $("#" + p).hidden = p !== id; });
    $("#menu").hidden = id === "pVao" || id === "pTra"; // đang thu tiền thì không cho rời màn hình
    document.querySelectorAll("#menu button").forEach(function (b) { b.classList.toggle("on", b.dataset.p === id); });
    window.scrollTo(0, 0);
  }
  function saiPin(r) { if (r.code !== "PIN") return false; ghi(sessionStorage, "cd27_pin", ""); S.pin = ""; $("#pin").value = ""; mo("pVao"); $("#loiVao").textContent = "Mã PIN không đúng, bạn nhập lại nhé."; return true; }

  if (API.demo) { $("#thu").hidden = false; $("#thu").textContent = "Bản dùng thử, không ghi vào Sheet thật. PIN: " + CD_CONFIG.DEMO.PIN; $("#quet").href += "?demo=1"; }

  /* ---------- vào ca ---------- */
  $("#ten").value = S.ten;
  function vao() {
    S.pin = $("#pin").value.trim() || S.pin; S.ten = $("#ten").value.trim();
    if (!S.pin) { $("#loiVao").textContent = "Bạn nhập mã PIN trước nhé."; return; }
    var b = $("#nutVao"); b.disabled = true; b.textContent = "Đang vào ca…"; $("#loiVao").textContent = "";
    goi("stats").then(function (r) {
      if (saiPin(r)) return;
      if (!r.ok) { $("#loiVao").textContent = r.error || "Chưa vào được, bạn thử lại nhé."; return; }
      ghi(sessionStorage, "cd27_pin", S.pin); ghi(localStorage, "cd27_staff", S.ten);
      $("#ai").textContent = S.ten || "Ca trực"; nhan(r);
      var cu = null; try { cu = JSON.parse(doc(sessionStorage, "cd27_ban")); } catch (e) { }
      if (cu && cu.id) { S.don = cu; veTra(); } else mo("pBan"); // tải lại trang lúc đang thu tiền: quay về đúng đơn đó
    }, function () { $("#loiVao").textContent = "Mạng chập chờn, bạn thử lại nhé."; }).then(function () { b.disabled = false; b.textContent = "Vào ca"; });
  }
  $("#nutVao").addEventListener("click", vao);
  ["#pin", "#ten"].forEach(function (x) { $(x).addEventListener("keydown", function (e) { if (e.key === "Enter") vao(); }); });

  /* ---------- chọn vé ---------- */
  function nhan(r) { S.tt = { gia: r.tickets[LOAI].door, con: r.seats.doorLeft, toiDa: (r.maxPerOrder || {})[LOAI] || 8, bank: r.bank || CD_CONFIG.DEMO.BANK, qr: !!r.doorQr }; veBan(); }
  function lamMoi() { return goi("stats").then(function (r) { if (r.ok) nhan(r); else saiPin(r); }, function () { }); }
  function veBan() {
    var t = S.tt, max = Math.min(8, t.toiDa), h = ""; if (S.n > Math.min(max, t.con)) S.n = Math.max(1, Math.min(max, t.con));
    $("#canhCu").hidden = t.qr; $("#form").hidden = !t.con;
    $("#conH").textContent = t.con ? "Còn " + t.con + " chỗ" : "Đã hết chỗ";
    $("#conP").textContent = t.con ? tien(t.gia) + " một người, gồm 1 đồ uống" : "Nhà đã đủ khách. Có đơn huỷ thì chỗ tự hiện lại ở đây.";
    for (var i = 1; i <= max; i++) h += '<button type="button" class="so' + (i === S.n ? " on" : "") + '" aria-pressed="' + (i === S.n) + '" data-n="' + i + '"' + (i > t.con ? " disabled" : "") + ' aria-label="' + i + ' vé">' + i + "</button>";
    $("#sl").innerHTML = h;
    document.querySelectorAll("#tra button").forEach(function (b) { var on = b.dataset.v === S.tra; b.classList.toggle("on", on); b.setAttribute("aria-pressed", on); });
    $("#tongP").textContent = S.n + " vé"; $("#tong").textContent = tien(S.n * t.gia);
    $("#nutThu").textContent = S.tra === "ck" ? "Hiện mã chuyển khoản" : "Thu tiền mặt";
  }
  $("#sl").addEventListener("click", function (e) { var b = e.target.closest("button"); if (b) { S.n = +b.dataset.n; veBan(); } });
  $("#tra").addEventListener("click", function (e) { var b = e.target.closest("button"); if (b) { S.tra = b.dataset.v; veBan(); } });
  $("#nutThu").addEventListener("click", function () {
    var b = this, chu = b.textContent; b.disabled = true; b.textContent = "Đang kiểm tra số chỗ…"; $("#loiBan").textContent = "";
    var n = S.n;
    // hỏi lại số chỗ ngay trước khi thu tiền, vì người khác có thể vừa bán
    goi("stats").then(function (r) {
      if (saiPin(r)) return; if (!r.ok) { $("#loiBan").textContent = r.error || "Hệ thống đang bận, bạn thử lại nhé."; return; }
      nhan(r);
      if (n > S.tt.con) { $("#loiBan").textContent = S.tt.con ? "Vừa có người bán thêm, giờ chỉ còn " + S.tt.con + " chỗ. Bạn chọn lại số vé nhé." : ""; return; }
      S.don = { id: maDon(), n: n, tra: S.tra, tong: n * S.tt.gia, ten: $("#kTen").value.trim(), sdt: $("#kSdt").value.trim() };
      ghi(sessionStorage, "cd27_ban", JSON.stringify(S.don)); veTra();
    }, function () { $("#loiBan").textContent = "Mạng chập chờn, bạn thử lại nhé."; }).then(function () { b.disabled = false; if (b.textContent.indexOf("Đang") === 0) b.textContent = chu; });
  });

  /* ---------- thu tiền ---------- */
  function veTra() {
    var d = S.don, ck = d.tra === "ck", nd = d.id.replace("-", ""), b = S.tt.bank;
    if (ck) {
      $("#hopTra").innerHTML = '<h1>Mời khách quét mã</h1><div class="the"><div class="lon">Quét bằng app ngân hàng</div><small lang="en">Scan with your banking app</small><canvas id="qrTra" role="img" aria-label="Mã QR chuyển khoản ' + tien(d.tong) + '"></canvas>' +
        '<div class="so">' + tien(d.tong) + '</div><small>' + d.n + ' vé Countdown Party 2027</small><dl><dt>Ngân hàng</dt><dd>' + esc(b.name) + "</dd><dt>Số tài khoản</dt><dd>" + esc(b.account) + "</dd>" + (b.holder ? "<dt>Chủ tài khoản</dt><dd>" + esc(b.holder) + "</dd>" : "") + "<dt>Nội dung</dt><dd>" + nd + "</dd></dl></div>";
      HNB.drawQr($("#qrTra"), HNB.vietQr(b, d.tong, nd), 640);
      $("#nhacTra").textContent = "Chỉ bấm khi tiền đã về tài khoản. Ảnh chụp màn hình của khách thì chưa đủ nhé.";
      $("#nutXong").textContent = "Tiền đã về, xuất vé";
    } else {
      var to = [500000, 1000000].map(function (m) { return Math.ceil(d.tong / m) * m; }).filter(function (v, i, a) { return v > d.tong && a.indexOf(v) === i; });
      $("#hopTra").innerHTML = '<h1>Thu tiền mặt</h1><div class="tien"><div class="so">' + tien(d.tong) + "</div><p>" + d.n + " vé, " + tien(d.tong / d.n) + ' một vé</p><div class="chip" id="dua"><button type="button" data-v="' + d.tong + '">Khách đưa đủ</button>' + to.map(function (v) { return '<button type="button" data-v="' + v + '">Đưa ' + tien(v) + "</button>"; }).join("") + '</div><p class="thoi" id="thoi" aria-live="polite"></p></div>';
      $("#dua").addEventListener("click", function (e) { var x = e.target.closest("button"); if (!x) return; this.querySelectorAll("button").forEach(function (y) { y.classList.toggle("on", y === x); }); var th = x.dataset.v - d.tong; $("#thoi").textContent = th ? "Trả lại khách " + tien(th) : "Không phải trả lại"; });
      $("#nhacTra").textContent = "Đếm đủ tiền rồi mới xuất vé.";
      $("#nutXong").textContent = "Đã nhận đủ tiền, xuất vé";
    }
    $("#loiTra").textContent = d.mo ? "Lần trước mạng rớt giữa chừng. Bấm xuất vé lại, đơn này không bị tính hai lần." : ""; mo("pTra");
  }
  $("#nutXong").addEventListener("click", function () {
    var b = this, d = S.don, chu = b.textContent, it = {}; it[LOAI] = d.n;
    b.disabled = $("#nutLui").disabled = true; b.textContent = "Đang xuất vé…"; $("#loiTra").textContent = "";
    goi("door", { id: d.id, items: it, pay: d.tra, name: d.ten, phone: d.sdt, qr: 1 }).then(function (r) {
      if (saiPin(r)) return; // đơn vẫn còn nhớ, vào ca lại là quay về đây
      if (r.seats) S.tt.con = r.seats.doorLeft;
      if (!r.ok) { $("#loiTra").textContent = r.code === "FULL" ? "Hết chỗ mất rồi, giờ còn " + S.tt.con + " chỗ. Nhờ bạn trả lại tiền cho khách hoặc gọi quản lý." : (r.error || "Hệ thống đang bận, bạn thử lại nhé."); return; }
      if (navigator.vibrate) try { navigator.vibrate(120); } catch (e) { }
      xoaDon(); S.lui = "pBan"; veVe(r.order || { orderId: r.orderId, total: r.total, tickets: [], n: d.n }, true); lamMoi();
    }, function () {
      d.mo = 1; ghi(sessionStorage, "cd27_ban", JSON.stringify(d));
      $("#loiTra").textContent = "Mạng rớt, chưa chắc vé đã ghi. Bấm xuất vé lại, đơn này không bị tính hai lần.";
    }).then(function () { b.disabled = $("#nutLui").disabled = false; b.textContent = chu; });
  });
  $("#nutLui").addEventListener("click", function () {
    var mo_ = S.don && S.don.mo; ghi(sessionStorage, "cd27_ban", ""); S.don = null; $("#loiBan").textContent = "";
    if (mo_) moDs("Đơn vừa rồi có thể đã ghi trước khi mạng rớt. Bạn xem trong danh sách này trước khi bán lại nhé."); else { mo("pBan"); lamMoi(); }
  });
  function xoaDon() { ghi(sessionStorage, "cd27_ban", ""); S.don = null; S.n = 1; $("#kTen").value = $("#kSdt").value = ""; }

  /* ---------- vé đã xuất ---------- */
  function linkVe(o) { return GOC + (o.tickets.length > 1 ? "cac-ve.html?t=" : "ve.html?t=") + o.tickets[0].token; }
  function veVe(o, moi) {
    S.ve = o; var k = o.tickets, n = k.length, el = $("#pVe");
    if (!n) { el.innerHTML = "<h1>Đã ghi " + (o.n || "") + ' vé</h1><div class="ok">Đơn ' + esc(o.orderId) + ", " + tien(o.total) + '. Mời khách vào luôn, bản này chưa xuất được mã QR.</div><div class="nut"><button class="btn" type="button" data-v="tiep">Bán cho khách tiếp theo</button></div>'; mo("pVe"); return; }
    var chua = k.filter(function (x) { return x.status === "Hợp lệ"; }).length, xong = !chua, nhieu = n > 1;
    el.innerHTML = "<h1>" + (moi ? "Đã xuất " + n + " vé" : "Đơn " + esc(o.orderId)) + '</h1><div class="the"><div class="lon">Quét mã này để nhận vé</div><small lang="en">Scan with your camera to get your ticket' + (nhieu ? "s" : "") + '</small><canvas id="qrVe" role="img" aria-label="Mã QR mở vé trên điện thoại khách"></canvas>' +
      '<div class="lon">' + esc(o.name) + "</div><small>" + n + " vé, " + tien(o.total) + (o.pay ? ", " + (o.pay === "tm" ? "tiền mặt" : "chuyển khoản") : "") + (o.at ? ", bán lúc " + gio(o.at) : "") + "</small></div>" +
      (xong ? '<div class="ok" id="daVao">' + (nhieu ? "Cả " + n + " khách" : "Khách") + " đã vào cửa. Nhớ đưa " + n + " phiếu đồ uống.</div>" : '<p class="nhac">Khách vào ngay thì bấm nút dưới. Khách vào sau thì ra cửa quét từng vé như bình thường.</p>') +
      '<p class="loi" id="loiVe" role="alert" ' + (xong ? "hidden" : "") + '></p><div class="nut">' + (xong ? "" : '<button class="btn" type="button" data-v="vao">Cho ' + (chua > 1 ? chua + " khách" : "khách") + " vào luôn</button>") +
      '<button class="btn' + (xong ? "" : " vien") + '" type="button" data-v="tiep">' + (moi ? "Bán cho khách tiếp theo" : "Về danh sách") + "</button>" +
      '<div class="hai"><button class="btn vien" type="button" data-v="gui">' + (navigator.share ? "Gửi link vé" : "Chép link vé") + '</button><button class="btn vien" type="button" data-v="in">In vé giấy</button></div></div>' +
      "<details><summary>Mã của từng vé</summary><p class=\"phu\">Để quét ở cửa ngay trên máy này, hoặc cho khách chụp lại.</p><div class=\"tung\">" + k.map(function (x) { return '<div><canvas data-t="' + x.token + '" role="img" aria-label="Mã vé ' + esc(x.id) + '"></canvas>' + esc(x.id) + (x.status === "Đã dùng" ? "<br>Đã vào " + esc(x.checkinAt) : "") + "</div>"; }).join("") + "</div></details>";
    HNB.drawQr($("#qrVe"), linkVe(o), 600);
    el.querySelectorAll("[data-t]").forEach(function (c) { HNB.drawQr(c, "CD27:" + c.dataset.t, 360); });
    mo("pVe");
  }
  $("#pVe").addEventListener("click", function (e) {
    var b = e.target.closest("button[data-v]"), v = b && b.dataset.v, o = S.ve; if (!v) return;
    if (v === "tiep") { if (S.lui === "pDs") moDs(); else { mo("pBan"); lamMoi(); } }
    if (v === "in") inVe(o);
    if (v === "gui") {
      var u = linkVe(o); if (navigator.share) navigator.share({ title: "Countdown Party 2027", text: "Vé Countdown Party 2027 của bạn đây, hẹn gặp hàng xóm tối nay nhé.", url: u }).catch(function () { });
      else navigator.clipboard.writeText(u).then(function () { b.textContent = "Đã chép link"; }, function () { b.textContent = "Chưa chép được"; });
    }
    if (v === "vao") {
      var chu = b.textContent; b.disabled = true; b.textContent = "Đang ghi…"; $("#loiVe").textContent = "";
      goi("doorIn", { orderId: o.orderId }).then(function (r) { if (saiPin(r)) return; if (r.ok) veVe(r.order, S.lui === "pBan"); else throw r; })
        .catch(function (r) { b.disabled = false; b.textContent = chu; $("#loiVe").textContent = r && r.error || "Mạng rớt, bạn bấm lại nhé. Bấm lại không bị tính hai lần."; });
    }
  });
  function inVe(o) {
    var h = $("#in"); h.innerHTML = o.tickets.map(function (x, i) {
      return "<section><div>Hanoi Neighbors</div><b>Countdown Party 2027</b><div>31.12.2026, mở cửa 20:30<br>Tầng 6, 131 Hoàng Cầu, Hà Nội</div><canvas data-t=\"" + x.token + '"></canvas><b>Vé ' + (i + 1) + "/" + o.tickets.length + "</b><div>" + esc(x.name) + "<br>" + esc(x.id) + "<br>Gồm 1 đồ uống. Mỗi mã dùng một lần.<br>Tự nhiên như ở nhà.</div></section>";
    }).join("");
    h.querySelectorAll("canvas").forEach(function (c) { HNB.drawQr(c, "CD27:" + c.dataset.t, 480); });
    window.print();
  }

  /* ---------- đã bán ---------- */
  function moDs(nhac) {
    mo("pDs"); $("#tk").innerHTML = ""; $("#ds").innerHTML = '<p class="phu">Đang tải…</p>';
    goi("doorList").then(function (r) {
      if (saiPin(r)) return; if (!r.ok) { $("#ds").innerHTML = '<p class="phu">' + esc(r.error || "Chưa tải được, bạn thử lại nhé.") + "</p>"; return; }
      var t = { tm: [0, 0], ck: [0, 0], "": [0, 0] }; S.ds = r.orders;
      r.orders.forEach(function (o) { t[o.pay][0] += o.total; t[o.pay][1] += o.tickets.length; });
      $("#tk").innerHTML = [["tm", "Tiền mặt"], ["ck", "Chuyển khoản"], ["", "Chưa ghi cách trả"]].filter(function (x) { return x[0] || t[""][1]; }).map(function (x) { return "<div><b>" + tien(t[x[0]][0]) + "</b><span>" + x[1] + ", " + t[x[0]][1] + " vé</span></div>"; }).join("");
      $("#ds").innerHTML = (nhac ? '<div class="canh">' + esc(nhac) + "</div>" : "") + (r.orders.map(function (o, i) {
        var v = o.tickets.filter(function (k) { return k.status === "Đã dùng"; }).length, n = o.tickets.length;
        return '<button type="button" data-i="' + i + '"><span><b>' + esc(o.name) + "</b><small>" + esc(o.orderId.replace("-", "")) + ", " + gio(o.at) + (o.by ? ", " + esc(o.by) + " bán" : "") + "</small></span><em>" + n + " vé, " + tien(o.total) + "<small>" + (v === n ? "Đã vào cửa" : v ? "Đã vào " + v + "/" + n : "Chưa vào") + "</small></em></button>";
      }).join("") || '<p class="phu">Chưa bán vé nào tại cửa.</p>');
    }, function () { $("#ds").innerHTML = '<p class="phu">Mạng chập chờn, bạn bấm lại Đã bán nhé.</p>'; });
  }
  $("#ds").addEventListener("click", function (e) { var b = e.target.closest("button[data-i]"); if (b) { S.lui = "pDs"; veVe(S.ds[+b.dataset.i], false); } });
  $("#menu").addEventListener("click", function (e) { var p = e.target.dataset.p; if (p === "pBan") { mo(p); lamMoi(); } if (p === "pDs") moDs(); });
  setInterval(function () { if (!document.hidden && !$("#pBan").hidden && !$("#nutThu").disabled) lamMoi(); }, 45000); // máy khác bán thì số chỗ ở đây cũng đổi

  if (S.pin) { $("#pin").value = S.pin; vao(); } else mo("pVao");
})();
