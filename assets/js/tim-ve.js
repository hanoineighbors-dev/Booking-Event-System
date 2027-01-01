/* =====================================================================
   tim-ve.js: "Tìm lại vé của mình". Nút mở: bất kỳ phần tử nào có data-tim-ve.

   Khách nhập email, backend gửi một link có hạn về chính email đó, mở link mới thấy đơn.
   - Không bao giờ hiện đơn chỉ vì khách gõ đúng email hay số điện thoại.
   - Câu trả lời giống nhau dù email có đơn hay không.
   - Mã trong link được bỏ khỏi thanh địa chỉ ngay khi trang mở, không gửi cho công cụ đo lường.
   Backend chưa cập nhật (stats không có `lookup: true`): hướng dẫn tìm trong hộp thư và nhắn cho Xóm.

   Trang sự kiện: HNB.timVe({ nights: [{slug, name, subject, api}], don: <đối tượng HNB.donVe>, inbox })
   Trang /events/: đọc từ thẻ sự kiện có data-api (su-kien.js gọi giúp).
   ===================================================================== */
(function () {
  "use strict";
  var HNB = window.HNB, esc = HNB.esc;
  var T = {
    vi: {
      h: "Tìm lại vé của mình", dong: "Đóng", may: "Đơn trên máy này", mo: "Mở đơn", emailH: "Tìm bằng email",
      p: "Bạn nhập email đã dùng để đặt vé. Nhà gửi cho bạn một link, mở link là thấy đơn và vé QR.",
      dem: "Bạn tìm vé đêm nào?", email: "Email đã đặt vé", gui: "Gửi link cho mình", dangGui: "Đang gửi…",
      kin: "Để giữ kín thông tin của bạn, vé chỉ mở được từ link gửi về đúng email đó.",
      loiEmail: "Email chưa đúng, bạn xem lại giúp nhé.", loi: "Chưa gửi được. Bạn thử lại, hoặc nhắn cho Xóm nhé.", ban: "Nhà đang nhận nhiều yêu cầu quá. Bạn nhắn cho Xóm để được giúp ngay nhé.",
      xong: "Bạn mở hộp thư nhé", xongP: "Nếu <b>{email}</b> có đơn, link mở đơn đang trên đường tới. Link dùng được trong {phut} phút. Chưa thấy thì bạn xem cả mục Thư rác hoặc Quảng cáo.",
      lai: "Nhập email khác", nhan: "Nhắn cho Xóm",
      cu: "Vé đã xác nhận nằm trong email của bạn, tiêu đề bắt đầu bằng <b>{tieuDe}</b>. Bạn tìm cả trong mục Thư rác nhé.", cu2: "Chưa thấy, hoặc đơn đang chờ chuyển khoản? Bạn nhắn cho Xóm kèm tên và email đã đặt, chúng mình tìm giúp.",
      dangMo: "Đang mở đơn của bạn…", het: "Link này đã hết hạn. Bạn nhập email để nhận link mới nhé.", loiMo: "Mạng chập chờn nên chưa mở được đơn. Bạn thử lại nhé.", thuLai: "Thử lại",
      chon: "Đơn của bạn", chonP: "Bạn chọn đơn muốn mở.", tt: { pay: "Chờ chuyển khoản", wait: "Đang kiểm tra", done: "Đã có vé", cancel: "Hết giờ giữ chỗ hoặc đã huỷ" }
    },
    en: {
      h: "Find my tickets", dong: "Close", may: "Booked on this device", mo: "Open", emailH: "Find by email",
      p: "Enter the email you booked with. We will send you a link that opens your booking and QR tickets.",
      dem: "Which night?", email: "Email used for booking", gui: "Send me the link", dangGui: "Sending…",
      kin: "To keep your details private, tickets only open from the link sent to that email.",
      loiEmail: "Please check your email address.", loi: "That did not go through. Please try again, or message us.", ban: "We are getting a lot of requests right now. Message us and we will help you directly.",
      xong: "Check your inbox", xongP: "If there is a booking under <b>{email}</b>, a link is on its way. It works for {phut} minutes. Nothing yet? Have a look in Spam or Promotions.",
      lai: "Use another email", nhan: "Message us",
      cu: "Confirmed tickets are in your email, in a message whose subject starts with <b>{tieuDe}</b>. Have a look in Spam too.", cu2: "Cannot find it, or still waiting to pay? Message us with your name and booking email and we will look it up.",
      dangMo: "Opening your booking…", het: "This link has expired. Enter your email and we will send a new one.", loiMo: "The connection is shaky and your booking did not open. Please try again.", thuLai: "Try again",
      chon: "Your bookings", chonP: "Pick the one you want to open.", tt: { pay: "Waiting for transfer", wait: "Being checked", done: "Tickets ready", cancel: "Hold ended or cancelled" }
    }
  };
  function lang() { return document.documentElement.lang === "en" ? "en" : "vi"; }

  HNB.timVe = function (o) {
    var dlg = document.createElement("dialog"), w, from = null, ready = {}, view = null, night = 0, token = "";
    dlg.className = "tv" + (o.theme ? " tv-" + o.theme : ""); dlg.setAttribute("aria-labelledby", "tvH");
    document.body.appendChild(dlg);

    // backend của từng đêm đã hỗ trợ gửi link chưa? Chỉ hỏi khi khách mở hộp này.
    function ask(n) {
      if (ready[n.slug]) return ready[n.slug];
      return (ready[n.slug] = n.api.get({ action: "stats" }).then(function (r) { return !!(r && r.ok && r.lookup); }, function () { delete ready[n.slug]; return false; }));
    }
    function mine() {
      var l = [];
      o.nights.forEach(function (n) {
        var p = null, old = []; try { p = JSON.parse(localStorage.getItem(n.storeKey)); old = JSON.parse(localStorage.getItem(n.storeKey + "_cu")) || []; } catch (e) { }
        (p && p.orderId ? [p.orderId] : []).concat(old).forEach(function (id, i, a) { if (a.indexOf(id) === i) l.push({ id: id, n: n }); });
      });
      return l.slice(0, 5);
    }
    function orderRow(id, n, sub) {
      var inner = "<span><b>" + esc(id) + "</b><small>" + esc(sub) + "</small></span><i>" + w.mo + "</i>";
      return "<li>" + (o.don ? '<button type="button" data-mo="' + esc(id) + '">' + inner + "</button>" : '<a href="' + esc(n.url) + (/\?/.test(n.url) ? "&" : "?") + "order=" + encodeURIComponent(id) + '" data-mo="' + esc(id) + '">' + inner + "</a>") + "</li>";
    }
    function inbox(cls) { return '<a class="' + cls + '" href="' + esc(o.inbox) + '" target="_blank" rel="noopener">' + w.nhan + "</a>"; }

    var V = {
      form: function (msg) {
        var m = mine(), h = msg ? '<p class="tv-note" role="status">' + msg + "</p>" : "";
        if (m.length) h += "<h3>" + w.may + '</h3><ul class="tv-list">' + m.map(function (x) { return orderRow(x.id, x.n, x.n.name); }).join("") + "</ul><h3>" + w.emailH + "</h3>";
        if (o.nights.length > 1) h += '<fieldset><legend>' + w.dem + "</legend>" + o.nights.map(function (n, i) { return '<label class="tv-dem"><input type="radio" name="tvDem" value="' + i + '"' + (i === night ? " checked" : "") + "><span>" + esc(n.name) + "</span></label>"; }).join("") + "</fieldset>";
        return h + '<div data-cho><div class="tv-spin" aria-hidden="true"></div></div>';
      },
      sent: function (d) { return '<p role="status">' + w.xongP.replace("{email}", esc(d.email)).replace("{phut}", d.min || 30) + '</p><div class="tv-acts"><button type="button" class="tv-btn ghost" data-lai>' + w.lai + "</button>" + inbox("tv-btn ghost") + "</div>"; },
      load: function () { return '<p role="status">' + w.dangMo + '</p><div class="tv-spin" aria-hidden="true"></div>'; },
      net: function () { return '<p role="alert">' + w.loiMo + '</p><div class="tv-acts"><button type="button" class="tv-btn" data-thu>' + w.thuLai + "</button>" + inbox("tv-btn ghost") + "</div>"; },
      list: function (d) { return "<p>" + w.chonP + '</p><ul class="tv-list">' + d.map(function (x) { return orderRow(x.orderId, o.nights[0], w.tt[HNB.stage(x.status)] + (o.what ? " · " + o.what(x) : "")); }).join("") + "</ul>"; }
    };
    var data = null;
    function draw(v, d) {
      w = T[lang()]; view = v; data = d;
      var old = dlg.querySelector("input[type=email]"), typed = old ? old.value : "";
      dlg.innerHTML = '<div class="tv-in"><button type="button" class="tv-x" data-dong aria-label="' + w.dong + '">×</button><h2 id="tvH" tabindex="-1">' + (v === "sent" ? w.xong : v === "list" ? w.chon : w.h) + "</h2>" + V[v](d) + "</div>";
      if (v === "form") fill(typed);
      dlg.querySelector("#tvH").focus({ preventScroll: true });
    }
    // phần dưới của form: có hỗ trợ gửi link thì hiện ô email, chưa thì chỉ cách tìm khác
    function fill(typed) {
      var n = o.nights[night], slot = dlg.querySelector("[data-cho]");
      ask(n).then(function (yes) {
        if (view !== "form" || !slot.isConnected || n !== o.nights[night]) return;
        if (!yes) { slot.innerHTML = "<p>" + w.cu.replace("{tieuDe}", esc(n.subject)) + "</p><p>" + w.cu2 + '</p><div class="tv-acts">' + inbox("tv-btn") + "</div>"; return; }
        var cu = slot.querySelector("#tvEmail"); if (cu) typed = cu.value; // khách đã gõ trong lúc chờ: giữ lại
        slot.innerHTML = "<p>" + w.p + '</p><form novalidate><label for="tvEmail">' + w.email + '</label><input id="tvEmail" type="email" inputmode="email" autocomplete="email" autocapitalize="off" spellcheck="false" maxlength="120" aria-describedby="tvErr"><p class="tv-err" id="tvErr" role="alert"></p><button type="submit" class="tv-btn">' + w.gui + '</button><p class="tv-fine">' + w.kin + "</p></form>";
        slot.querySelector("input").value = typed || "";
      });
    }
    function open(v, d) {
      if (!dlg.open) { from = document.activeElement; if (dlg.showModal) dlg.showModal(); else dlg.setAttribute("open", ""); document.documentElement.classList.add("tv-mo"); }
      draw(v || "form", d);
    }
    function close() { if (dlg.close) dlg.close(); else { dlg.removeAttribute("open"); done(); } }
    function done() { document.documentElement.classList.remove("tv-mo"); dlg.innerHTML = ""; if (from && from.focus && document.contains(from)) from.focus({ preventScroll: true }); }
    dlg.addEventListener("close", done);
    function openOrder(id) { close(); if (o.don) o.don.openId(id); HNB.track("ticket_retrieved", { event_id: o.nights[night].slug }); }

    dlg.addEventListener("click", function (e) {
      var b;
      if (e.target === dlg || e.target.closest("[data-dong]")) return close();
      if (e.target.closest("[data-lai]")) return draw("form");
      if (e.target.closest("[data-thu]")) return viaToken();
      if ((b = e.target.closest("[data-mo]")) && b.tagName === "BUTTON") openOrder(b.getAttribute("data-mo"));
    });
    dlg.addEventListener("change", function (e) { if (e.target.name === "tvDem") { night = +e.target.value; var f = dlg.querySelector("#tvEmail"); fill(f ? f.value : ""); } });
    dlg.addEventListener("input", function (e) { if (e.target.id === "tvEmail") { dlg.querySelector("#tvErr").textContent = ""; e.target.removeAttribute("aria-invalid"); } });
    dlg.addEventListener("submit", function (e) {
      e.preventDefault();
      var i = dlg.querySelector("#tvEmail"), v = i.value.trim(), err = dlg.querySelector("#tvErr"), b = dlg.querySelector("[type=submit]");
      if (b.disabled) return;
      if (!HNB.emailOk(v)) { err.textContent = w.loiEmail; i.setAttribute("aria-invalid", "true"); i.focus(); return; }
      b.disabled = true; b.textContent = w.dangGui; err.textContent = "";
      o.nights[night].api.post({ action: "lookup", email: v, lang: lang() }).then(function (r) {
        if (!b.isConnected) return;
        if (r && r.ok) return draw("sent", { email: v, min: r.minutes });
        b.disabled = false; b.textContent = w.gui; err.textContent = r && r.code === "BUSY" ? w.ban : r && r.code === "EMAIL" ? w.loiEmail : w.loi;
      }, function () { if (b.isConnected) { b.disabled = false; b.textContent = w.gui; err.textContent = w.loi; } });
    });
    document.addEventListener("click", function (e) { var b = e.target.closest && e.target.closest("[data-tim-ve]"); if (b) { e.preventDefault(); if (o.don && o.don.isOpen()) o.don.close(); open("form"); } });
    document.addEventListener("hnb:lang", function () { if (dlg.open) draw(view, data); });

    // khách mở link trong email: ?xem=<mã>
    function viaToken() {
      open("load");
      o.nights[0].api.post({ action: "myorders", t: token }).then(function (r) {
        if (r && r.ok && r.orders.length === 1) return openOrder(r.orders[0].orderId);
        if (r && r.ok && r.orders.length) return draw("list", r.orders);
        draw("form", w.het);
      }, function () { draw("net"); });
    }
    if (o.don) {
      var u = new URL(location.href); token = u.searchParams.get("xem") || "";
      if (token) { u.searchParams.delete("xem"); try { history.replaceState(history.state, "", u.href); } catch (e) { } viaToken(); }
    }
    return { open: open, viaLink: !!token };
  };
})();
