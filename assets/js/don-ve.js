/* =====================================================================
   don-ve.js: tờ thanh toán và vòng đời một đơn vé, dùng chung cho các trang sự kiện.
   Cần: dat-ve.js, ngon-ngu.js nạp trước. Trang có sẵn #sheet > #sheetIn và #resume (#resumeId, #resumeBtn, #resumeX).

   Các màn hình của một đơn:
     pay    chờ thanh toán: QR, số tài khoản, nội dung, giờ giữ chỗ
     wait   khách đã báo chuyển, Nhà đang kiểm tra (chưa bao giờ nói là đã nhận được tiền)
     done   đã xác nhận: vé QR, chỉ đường, lưu lịch
     cancel hết giờ giữ chỗ hoặc đơn đã huỷ
     load · lost (không tìm thấy mã đơn) · net (mạng lỗi): khi mở link ?order=

   Trạng thái luôn hỏi lại backend, bản lưu trong máy chỉ để biết khách có đơn nào.
   ===================================================================== */
(function () {
  "use strict";
  var HNB = window.HNB, esc = HNB.esc, money = HNB.money, pad = HNB.pad;

  HNB.addText({
    vi: {
      dong: "Đóng", an: "Ẩn", xemDon: "Xem đơn", maDon: "Mã đơn",
      b1: "Chuyển khoản", b2: "Nhà kiểm tra", b3: "Nhận vé QR", cacBuoc: "Các bước nhận vé",
      payH: "Chuyển khoản để giữ chỗ", payP: "Nhà đang giữ chỗ cho bạn. Bạn chuyển khoản theo thông tin bên dưới để hoàn tất nhé.",
      conGiu: "Chỗ được giữ thêm", toi: "tới {gio}",
      qrAlt: "Mã VietQR chuyển {tien}", qrLoi: "Mã QR chưa tải được. Bạn chuyển theo thông tin bên dưới nhé, vẫn đúng như vậy.", qrLuu: "Dùng app ngân hàng quét mã này. Đang xem trên điện thoại thì chụp màn hình rồi chọn ảnh trong app.",
      nganHang: "Ngân hàng", soTk: "Số tài khoản", chuTk: "Chủ tài khoản", soTien: "Số tiền", noiDung: "Nội dung",
      chep: "Chép", daChep: "Đã chép", chuaChep: "Chưa chép được", chepGi: "Chép {gi}",
      dung: "Bạn ghi đúng nội dung <b>{nd}</b> để chúng mình nhận ra đơn.",
      nhanVe: "Chuyển xong, bạn bấm nút bên dưới để báo Nhà. {xn} Có xác nhận rồi, vé QR được gửi về <b>{email}</b> và hiện tại đây.",
      xnCo: "Nhà kiểm tra {bao}.", xnKhong: "Nhà kiểm tra lần lượt từng đơn.",
      daCk: "Mình đã chuyển khoản", dangGui: "Đang gửi…", deSau: "Để sau, lưu đơn lại",
      loiGui: "Chưa gửi được, bạn bấm lại giúp nhé.", loiMang: "Mạng chập chờn, bạn bấm lại giúp nhé.",
      waitH: "Nhà đang kiểm tra", waitP: "Nhà đang kiểm tra giao dịch của bạn. Ngay khi xác nhận xong, vé sẽ được gửi về <b>{email}</b> và hiển thị tại đây.",
      waitLau: "{xn} Lâu hơn thế, bạn nhắn cho Xóm kèm mã đơn để được xem ngay.", waitLau0: "{xn} Cần gấp, bạn nhắn cho Xóm kèm mã đơn để được xem ngay.",
      moLai: "Bạn đóng trang cũng được. Mở lại trang này trên máy này là thấy đơn, hoặc lưu link đơn để mở ở máy khác. Ai có link cũng xem được vé, nên bạn giữ riêng nhé.",
      chepLink: "Chép link đơn", linkDaChep: "Đã chép link đơn", nhanXom: "Nhắn cho Xóm",
      doneH: "Vé của bạn đây", doneP: "Đơn đã xác nhận. Mỗi người một mã QR, tới cửa chỉ cần đưa mã.",
      khiNao: "Khi nào", oDau: "Ở đâu", chiDuong: "Chỉ đường", lich: "Lưu vào lịch",
      moVe: "Mở và lưu vé", guiVe: "Gửi vé", daChepVe: "Đã chép link vé", daVao: "Đã vào cửa", veHuy: "Vé đã huỷ", qrVe: "Mã QR vé {ma}", datThem: "Đặt thêm đơn khác",
      hetH: "Đơn đã hết giờ giữ chỗ", hetP: "Nhà chưa thấy chuyển khoản trong lúc giữ chỗ nên đã trả chỗ lại cho hàng xóm khác.",
      huyH: "Đơn này đã huỷ", huyP: "Đơn này không còn giữ chỗ nữa.",
      daTra: "<b>Bạn đã chuyển khoản rồi?</b> Đừng chuyển thêm lần nữa. Bạn nhắn cho Xóm kèm mã đơn, chúng mình đối chiếu rồi báo lại.", chuaTra: "Chưa chuyển thì bạn đặt lại đơn mới, nếu Nhà còn chỗ.",
      nhanDaTra: "Mình đã chuyển, nhắn cho Xóm", datLai: "Đặt đơn mới",
      loadH: "Đang mở đơn của bạn", lostH: "Chưa tìm thấy đơn này", lostP: "Bạn xem lại mã đơn trong link giúp nhé. Mã có dạng {mau}.", timVe: "Tìm lại vé qua email",
      netH: "Chưa mở được đơn", netP: "Mạng đang chập chờn. Đơn của bạn vẫn còn, bạn thử lại sau chốc lát nhé.", thuLai: "Thử lại",
      rDone: "đã có vé", rWait: "đang kiểm tra", rCancel: "hết giờ giữ chỗ", rPay: "chờ chuyển khoản", emailBan: "email của bạn"
    },
    en: {
      dong: "Close", an: "Hide", xemDon: "View", maDon: "Booking",
      b1: "Transfer", b2: "We check", b3: "Get your QR", cacBuoc: "How you get your ticket",
      payH: "Transfer to keep your seats", payP: "Your seats are on hold. Make the bank transfer below and you are all set.",
      conGiu: "Held for another", toi: "until {gio}",
      qrAlt: "VietQR code to transfer {tien}", qrLoi: "The QR code did not load. The details below work just the same.", qrLuu: "Scan with any Vietnamese banking app. Reading this on your phone? Take a screenshot and open it in the app.",
      nganHang: "Bank", soTk: "Account number", chuTk: "Account name", soTien: "Amount", noiDung: "Transfer note",
      chep: "Copy", daChep: "Copied", chuaChep: "Could not copy", chepGi: "Copy {gi}",
      dung: "Please write <b>{nd}</b> as the transfer note, exactly as shown, so we can match it to your booking. No Vietnamese bank account? Message us and we will help.",
      nhanVe: "Once you have paid, tap the button below to let us know. {xn} After that, your QR tickets are emailed to <b>{email}</b> and appear right here.",
      xnCo: "We check {bao}.", xnKhong: "We check each transfer by hand, in order.",
      daCk: "I have made the transfer", dangGui: "Sending…", deSau: "Save it for later",
      loiGui: "That did not go through. Please tap again.", loiMang: "The connection is shaky. Please tap again.",
      waitH: "We are checking", waitP: "We are checking your transfer. As soon as it is confirmed, your tickets will be emailed to <b>{email}</b> and shown right here.",
      waitLau: "{xn} If it takes longer, message us with your booking code and we will look right away.", waitLau0: "{xn} In a hurry? Message us with your booking code and we will look right away.",
      moLai: "You can close this page. Come back to it on this device to see your booking, or save the booking link to open it elsewhere. Anyone with the link can see the tickets, so keep it to yourself.",
      chepLink: "Copy booking link", linkDaChep: "Booking link copied", nhanXom: "Message us",
      doneH: "Your tickets are here", doneP: "Your booking is confirmed. One QR code per person. Just show it at the door.",
      khiNao: "When", oDau: "Where", chiDuong: "Directions", lich: "Add to calendar",
      moVe: "Open and save", guiVe: "Send", daChepVe: "Ticket link copied", daVao: "Already checked in", veHuy: "Cancelled", qrVe: "QR code for ticket {ma}", datThem: "Make another booking",
      hetH: "Your hold has run out", hetP: "We did not see a transfer while your seats were on hold, so they have gone back to other neighbors.",
      huyH: "This booking was cancelled", huyP: "This booking no longer holds any seats.",
      daTra: "<b>Already paid?</b> Please do not pay again. Message us with your booking code, and we will check the transfer and get back to you.", chuaTra: "Not paid yet? You can start a new booking if there are seats left.",
      nhanDaTra: "I have paid, message us", datLai: "Start a new booking",
      loadH: "Opening your booking", lostH: "We cannot find this booking", lostP: "Please check the booking code in your link. It looks like {mau}.", timVe: "Find my tickets by email",
      netH: "We could not open your booking", netP: "The connection is shaky. Your booking is safe, please try again in a moment.", thuLai: "Try again",
      rDone: "tickets ready", rWait: "being checked", rCancel: "hold ended", rPay: "waiting for transfer", emailBan: "your email"
    }
  });

  /* o: { slug, mau, storeKey, api, E, demo, qr, qrPrefix, cls: {main, ghost, small}, what(order), ticketName(k,i), ticketNote(k), bank(), onNew(), pay: {html(order), bind(order)} } */
  HNB.donVe = function (o) {
    var $ = function (s) { return document.querySelector(s); }, t = HNB.t, api = o.api, E = o.E;
    var sheet = $("#sheet"), box = $("#sheetIn"), resume = $("#resume"), POLL = api.demo ? 1500 : 15000;
    var cur = null, tick = 0, timer = 0, polls = 0, lastFocus = null, busy = false, D = {};
    var KEY = o.storeKey, OLD = KEY + "_cu";

    function read(k) { try { return JSON.parse(localStorage.getItem(k)); } catch (e) { return null; } }
    function write(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { } }
    // đơn trước đó trên máy này: giữ lại mã để "Tìm lại vé" còn mở được
    function keepOld(id) { var l = (read(OLD) || []).filter(function (x) { return x !== id; }); l.unshift(id); write(OLD, l.slice(0, 10)); }
    function save() { if (!cur || /load|lost|net/.test(cur.stage)) return; var p = read(KEY); if (p && p.orderId && p.orderId !== cur.orderId) keepOld(p.orderId); write(KEY, cur); }
    D.mine = function () { var p = read(KEY); return [p && p.orderId].concat(read(OLD) || []).filter(function (x, i, a) { return x && a.indexOf(x) === i; }); };

    function link(id) { return location.origin + location.pathname + "?order=" + encodeURIComponent(id) + (HNB.lang === "en" ? "&lang=en" : "") + (o.demo ? "&demo=1" : ""); }
    function veLink(k) { return new URL("ve.html?t=" + encodeURIComponent(k.token) + (HNB.lang === "en" ? "&lang=en" : "") + (o.demo ? "&demo=1" : ""), location.href).href; }
    function clock(d) { try { return new Intl.DateTimeFormat("en-GB", { timeZone: "Asia/Ho_Chi_Minh", hour: "2-digit", minute: "2-digit", day: "2-digit", month: "2-digit", hourCycle: "h23" }).formatToParts(new Date(d)).reduce(function (m, p) { m[p.type] = p.value; return m; }, {}); } catch (e) { return null; } }
    function until(d) { var p = d && clock(d); return p ? " (" + t("toi", { gio: p.hour + ":" + p.minute + ", " + p.day + "/" + p.month }) + ")" : ""; }
    function xn() { var c = E.confirm && E.confirm[HNB.lang]; return c ? t("xnCo", { bao: c }) : t("xnKhong"); }
    function email() { return esc(cur.email || t("emailBan")); }
    function inbox(cls, chu) { return '<a class="' + cls + '" href="' + esc(E.inbox) + '" target="_blank" rel="noopener">' + chu + "</a>"; }
    function row(k, v, copy) { return '<div class="r"><span>' + k + "</span><b" + (k === t("noiDung") ? ' class="note"' : "") + ">" + esc(v) + "</b>" + (copy ? '<button type="button" class="copy" data-copy="' + esc(copy) + '" aria-label="' + esc(t("chepGi", { gi: k.toLowerCase() })) + '">' + t("chep") + "</button>" : "") + "</div>"; }
    function steps(n) { return '<ol class="dv-steps" aria-label="' + t("cacBuoc") + '">' + [1, 2, 3].map(function (i) { return "<li" + (i === n ? ' aria-current="step"' : i < n ? ' class="ok"' : "") + ">" + t("b" + i) + "</li>"; }).join("") + "</ol>"; }
    function head(h, noOid) { return '<h3 id="sheetTitle" tabindex="-1">' + h + "</h3>" + (noOid ? "" : '<p class="oid">' + t("maDon") + " <b>" + esc(cur.orderId) + "</b>" + (o.what(cur) ? " · " + esc(o.what(cur)) : "") + "</p>"); }
    function acts(list) { return '<div class="acts"><p class="formerr" id="sheetErr" role="alert"></p>' + list.join("") + "</div>"; }
    function btn(cls, attr, chu) { return '<button type="button" class="' + cls + '" ' + attr + ">" + chu + "</button>"; }
    var C = o.cls;

    function qrImg() {
      var b = cur.bank || {};
      if (o.demo && !b.bin) return '<p class="fakeqr">VietQR</p>';
      return '<img src="https://img.vietqr.io/image/' + encodeURIComponent(b.bin) + "-" + encodeURIComponent(b.account) + "-compact2.png?amount=" + cur.amount + "&addInfo=" + encodeURIComponent(cur.note) +
        (b.holder ? "&accountName=" + encodeURIComponent(b.holder) : "") + '" alt="' + esc(t("qrAlt", { tien: money(cur.amount) })) + '" width="280" height="280">';
    }
    var VIEW = {
      pay: function () {
        var b = cur.bank || {};
        return head(t("payH")) + steps(1) + '<p class="msg">' + t("payP") + '</p><p class="amount">' + money(cur.amount) + '</p><p class="timer">' + t("conGiu") + ' <b id="hold" role="timer">--:--:--</b>' + until(cur.holdUntil) + "</p>" +
          (o.pay && o.pay.html(cur) || "") +
          '<div class="qr">' + qrImg() + '</div><p class="dv-hint">' + t("qrLuu") + '</p><div class="bank">' + row(t("nganHang"), b.name) + row(t("soTk"), b.account, b.account) + (b.holder ? row(t("chuTk"), b.holder) : "") +
          row(t("soTien"), money(cur.amount), String(cur.amount)) + row(t("noiDung"), cur.note, cur.note) + "</div>" +
          '<p class="warn">' + t("dung", { nd: esc(cur.note) }) + '</p><p class="msg">' + t("nhanVe", { xn: xn(), email: email() }) + "</p>" +
          acts([btn(C.main, 'id="paidBtn"', t("daCk")), btn(C.ghost, "data-close", t("deSau")), inbox("dv-link", t("nhanXom"))]);
      },
      wait: function () {
        return head(t("waitH")) + steps(2) + '<p class="msg">' + t("waitP", { email: email() }) + '</p><p class="msg">' + t(E.confirm && E.confirm[HNB.lang] ? "waitLau" : "waitLau0", { xn: xn() }) + '</p><p class="msg">' + t("moLai") + "</p>" +
          acts([inbox(C.main, t("nhanXom")), btn(C.ghost, "data-copy-link", t("chepLink")), btn(C.ghost, "data-close", t("dong"))]);
      },
      done: function () {
        var list = (cur.tickets || []).map(function (k, i) {
          var used = k.status === "Đã dùng", off = k.status !== "Hợp lệ", n = o.ticketNote(k);
          return '<li' + (off ? ' class="off"' : "") + ">" + (off ? "" : '<canvas data-qr="' + esc(o.qrPrefix + k.token) + '" role="img" aria-label="' + esc(t("qrVe", { ma: k.id })) + '"></canvas>') +
            "<div><b>" + esc(o.ticketName(k, i)) + "</b><span>" + esc(k.id) + (n ? "<br>" + esc(n) : "") + (off ? "<br>" + t(used ? "daVao" : "veHuy") : "") + "</span>" +
            (off ? "" : '<p><a href="' + esc(veLink(k)) + '" target="_blank" rel="noopener">' + t("moVe") + '</a><button type="button" data-share="' + i + '" aria-label="' + esc(t("guiVe") + " " + k.id) + '">' + t("guiVe") + "</button></p>") + "</div></li>";
        }).join("");
        return head(t("doneH")) + steps(3) + '<p class="msg">' + t("doneP") + '</p><ul class="dv-ve">' + list + "</ul>" +
          '<div class="dv-ev"><p><b>' + esc(E.title || E.name) + "</b></p><p>" + esc(o.when()) + "</p><p>" + esc(o.where()) + '</p><p class="dv-row"><a href="' + esc(E.mapUrl) + '" target="_blank" rel="noopener">' + t("chiDuong") + '</a><a href="' + esc(E.ics) + '" download>' + t("lich") + "</a></p></div>" +
          acts([btn(C.ghost, "data-copy-link", t("chepLink")), btn(C.ghost, "data-new", t("datThem")), btn(C.ghost, "data-close", t("dong"))]);
      },
      cancel: function () {
        return head(t(cur.expired ? "hetH" : "huyH")) + '<p class="msg">' + t(cur.expired ? "hetP" : "huyP") + '</p><p class="msg">' + t("daTra") + '</p><p class="msg">' + t("chuaTra") + "</p>" +
          acts([inbox(C.main, t("nhanDaTra")), btn(C.ghost, 'data-copy="' + esc(cur.orderId) + '"', t("chepGi", { gi: t("maDon").toLowerCase() }) + " " + esc(cur.orderId)), btn(C.ghost, "data-new", t("datLai"))]);
      },
      load: function () { return head(t("loadH")) + '<div class="dv-spin" aria-hidden="true"></div>'; },
      lost: function () { return head(t("lostH")) + '<p class="msg">' + t("lostP", { mau: o.mau }) + "</p>" + acts([HNB.timVe ? btn(C.main, "data-tim-ve", t("timVe")) : "", inbox(C.ghost, t("nhanXom")), btn(C.ghost, "data-close", t("dong"))]); },
      net: function () { return head(t("netH")) + '<p class="msg">' + t("netP") + "</p>" + acts([btn(C.main, "data-retry", t("thuLai")), btn(C.ghost, "data-close", t("dong"))]); }
    };

    function render(keepFocus) {
      clearInterval(tick); clearTimeout(timer);
      if (!cur) return;
      var y = sheet.scrollTop;
      box.innerHTML = '<button type="button" class="x" data-close aria-label="' + t("dong") + '">×</button>' + VIEW[cur.stage]();
      box.setAttribute("data-stage", cur.stage);
      if (cur.stage === "pay") {
        var end = new Date(cur.holdUntil).getTime(), run = function () {
          var z = Math.max(0, Math.floor((end - Date.now()) / 1000)), el = $("#hold"); if (!el) return;
          el.textContent = pad(Math.floor(z / 3600)) + ":" + pad(Math.floor(z % 3600 / 60)) + ":" + pad(z % 60);
          if (!z) { clearInterval(tick); D.check(); }
        };
        if (end) { run(); tick = setInterval(run, 1000); }
        $("#paidBtn").addEventListener("click", paid);
        var im = box.querySelector(".qr img"); if (im) im.addEventListener("error", function () { box.querySelector(".qr").innerHTML = '<p class="dv-qrloi">' + t("qrLoi") + "</p>"; });
        if (o.pay) o.pay.bind(cur);
        if (cur.momo && polls++ < 40) poll();
      }
      if (cur.stage === "wait") poll();
      if (cur.stage === "done") HNB.needQr(o.qr).then(function () { box.querySelectorAll("canvas[data-qr]").forEach(function (c) { HNB.drawQr(c, c.getAttribute("data-qr"), 360); }); }, function () { box.querySelectorAll("canvas[data-qr]").forEach(function (c) { c.remove(); }); });
      if (keepFocus) sheet.scrollTop = y; else { sheet.scrollTop = 0; $("#sheetTitle").focus({ preventScroll: true }); }
    }
    function isOpen() { return !sheet.hidden; }
    function show() {
      if (!isOpen()) { lastFocus = document.activeElement; sheet.hidden = false; document.body.style.overflow = "hidden"; }
      resume.hidden = true; document.dispatchEvent(new Event("hnb:sheet")); render();
    }
    function close() {
      sheet.hidden = true; document.body.style.overflow = ""; clearInterval(tick); clearTimeout(timer);
      if (cur && /load|lost|net/.test(cur.stage)) { cur = read(KEY); if (cur && !cur.stage) cur = null; }
      showResume(); document.dispatchEvent(new Event("hnb:sheet"));
      if (lastFocus && lastFocus.focus && document.contains(lastFocus)) lastFocus.focus({ preventScroll: true });
    }
    D.isOpen = isOpen; D.show = show; D.close = close; D.current = function () { return cur; };
    D.fail = function (m) { var e = $("#sheetErr"); if (e) e.textContent = m; };
    D.rerender = function () { if (isOpen()) render(true); showResume(); };
    D.save = save;

    function showResume() {
      var gone = E.end && Date.now() > new Date(E.end).getTime();
      resume.hidden = !cur || isOpen() || gone || /load|lost|net/.test(cur.stage); if (resume.hidden) return;
      $("#resumeId").textContent = cur.orderId + " · " + t({ done: "rDone", wait: "rWait", cancel: "rCancel", pay: "rPay" }[cur.stage]);
      $("#resumeBtn").textContent = t("xemDon"); $("#resumeX").setAttribute("aria-label", t("an"));
      document.dispatchEvent(new Event("hnb:sheet"));
    }

    // đơn vừa tạo xong
    D.start = function (r, mail) {
      cur = Object.assign({}, o.pickOrder(r), { orderId: r.orderId, amount: r.amount, note: r.transferNote || r.orderId.replace("-", ""), holdUntil: r.holdUntil, bank: r.bank || o.bank(), email: mail, stage: "pay" });
      polls = 0; save(); show();
    };
    // mở một đơn theo mã (link ?order=, hoặc từ "Tìm lại vé")
    D.openId = function (id, extra) {
      var p = read(KEY);
      cur = p && p.orderId === id ? p : Object.assign({ orderId: id, stage: "load" }, extra);
      if (p && p.orderId === id && extra) Object.assign(cur, extra);
      polls = 0; show(); return D.check();
    };
    function newOrder() { keepOld(cur.orderId); try { localStorage.removeItem(KEY); } catch (e) { } cur = null; close(); stripOrder(); o.onNew(); }
    function stripOrder() { try { var u = new URL(location.href); if (u.searchParams.has("order")) { u.searchParams.delete("order"); history.replaceState(history.state, "", u.href); } } catch (e) { } }

    function poll() { clearTimeout(timer); timer = setTimeout(function () { if (document.hidden) poll(); else D.check(); }, polls++ > 40 ? POLL * 4 : POLL); }
    D.check = function () {
      var c = cur; if (!c) return Promise.resolve();
      var momo = c.momo && c.stage !== "done"; // đơn đã mở MoMo: backend hỏi thẳng MoMo
      return (momo ? api.post({ action: "momoCheck", orderId: c.orderId }) : api.get({ action: "status", orderId: c.orderId })).then(function (r) {
        if (cur !== c) return;
        var was = c.stage, wasMsg = c.momoMsg, wasVe = JSON.stringify(c.tickets);
        if (!r || !r.ok) {
          var code = HNB.errCode(r);
          if (code === "NOT_FOUND") c.stage = "lost"; else if (was === "load") c.stage = "net";
        } else {
          Object.assign(c, o.pickOrder(r)); c.amount = r.amount || c.amount; c.holdUntil = r.holdUntil || c.holdUntil; c.bank = r.bank || c.bank || o.bank(); c.note = c.note || c.orderId.replace("-", ""); c.tickets = r.tickets;
          c.stage = HNB.stage(r.status);
          // backend cũ chưa có `expired`: đơn chưa báo chuyển mà quá giờ giữ thì là hết giờ
          c.expired = r.expired != null ? r.expired : was !== "wait" && was !== "done" && !!c.holdUntil && new Date(c.holdUntil).getTime() <= Date.now();
          if (o.afterStatus) o.afterStatus(c, r);
          save();
          if (c.stage === "done") paidOnce(c);
        }
        if (isOpen()) { if (was !== c.stage || wasMsg !== c.momoMsg) render(); else if (c.stage === "done" && wasVe !== JSON.stringify(c.tickets)) render(true); else if (c.stage === "wait" || (c.stage === "pay" && c.momo && polls < 40)) poll(); }
        else showResume();
      }, function () {
        if (cur !== c) return;
        if (c.stage === "load") { c.stage = "net"; if (isOpen()) render(); }
        else if (c.stage === "wait" && isOpen()) poll();
      });
    };
    // đo lường: mỗi đơn chỉ báo "đã xác nhận thanh toán" một lần, không gửi mã đơn
    function paidOnce(c) {
      var K = "hnb_da_do", l = read(K) || [], id = o.slug + ":" + c.orderId;
      if (l.indexOf(id) >= 0) return;
      if (HNB.track("payment_confirmed", Object.assign({ event_id: o.slug, order_value: c.amount, currency: "VND" }, o.trackOrder(c)))) { l.push(id); write(K, l.slice(-30)); }
    }

    function paid() {
      if (busy) return; busy = true;
      var c = cur, b = $("#paidBtn"); b.disabled = true; b.textContent = t("dangGui"); D.fail("");
      var bad = function (m) { var x = $("#paidBtn"); if (x) { x.disabled = false; x.textContent = t("daCk"); } D.fail(m); };
      api.post({ action: "paid", orderId: c.orderId }).then(function (r) {
        var code = r && r.ok ? "" : HNB.errCode(r);
        if (code && code !== "EXPIRED") return bad(HNB.lang === "vi" && r && r.error || t("loiGui"));
        polls = 0;
        if (!code && HNB.stage(r.status) === "done") return D.check(); // Nhà vừa xác nhận xong: hỏi lại để lấy vé
        if (code) { c.stage = "cancel"; c.expired = true; } else c.stage = "wait";
        save(); if (cur !== c) return; if (isOpen()) render(); else showResume();
      }, function () { bad(t("loiMang")); }).then(function () { busy = false; });
    }
    function flash(b, chu) { var g = b.textContent; if (b.dataset.busy) return; b.dataset.busy = 1; b.textContent = chu; b.classList.add("done"); setTimeout(function () { b.textContent = g; b.classList.remove("done"); delete b.dataset.busy; }, 1800); }
    sheet.addEventListener("click", function (e) {
      var q = function (s) { return e.target.closest(s); }, b;
      if (e.target === sheet || q("[data-close]")) return close();
      if (q("[data-new]")) return newOrder();
      if (q("[data-retry]")) { cur.stage = "load"; render(); return D.check(); }
      if ((b = q("[data-copy]"))) return HNB.copy(b.dataset.copy).then(function (ok) { flash(b, t(ok ? "daChep" : "chuaChep")); });
      if ((b = q("[data-copy-link]"))) return HNB.copy(link(cur.orderId)).then(function (ok) { flash(b, t(ok ? "linkDaChep" : "chuaChep")); });
      if ((b = q("[data-share]"))) {
        var k = cur.tickets[+b.dataset.share], u = veLink(k);
        if (navigator.share) return navigator.share({ title: E.title || E.name, text: t("shareText"), url: u }).catch(function () { });
        HNB.copy(u).then(function (ok) { flash(b, t(ok ? "daChepVe" : "chuaChep")); });
      }
    });
    document.addEventListener("keydown", function (e) {
      if (!isOpen() || document.querySelector("dialog[open]")) return;
      if (e.key === "Escape") close(); else HNB.trap(box, e);
    });
    document.addEventListener("visibilitychange", function () { if (!document.hidden && isOpen() && cur && cur.stage === "wait") D.check(); });
    $("#resumeBtn").addEventListener("click", function () { polls = 0; show(); D.check(); });
    $("#resumeX").addEventListener("click", function () { resume.hidden = true; document.dispatchEvent(new Event("hnb:sheet")); });
    document.addEventListener("hnb:lang", D.rerender);

    // quay lại trang: đơn trong link ?order=, hoặc đơn đã lưu trong máy
    D.resume = function (extra) {
      var id = new URLSearchParams(location.search).get("order");
      if (id) return D.openId(id.trim().toUpperCase(), extra);
      cur = read(KEY); if (cur && (!cur.orderId || !/^(pay|wait|done|cancel)$/.test(cur.stage))) cur = null;
      return cur ? D.check().then(showResume) : Promise.resolve();
    };
    return D;
  };
})();
