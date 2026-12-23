/* Đo lường: Google Analytics + Meta Pixel cho hanoineighbors.com.
   - Chỉ tải hai công cụ này SAU KHI khách bấm "Đồng ý" (Luật Bảo vệ dữ liệu cá nhân 91/2025/QH15, Điều 28).
   - Không gửi tên, số điện thoại, email. Bỏ mã đơn, mã vé khỏi địa chỉ trang trước khi gửi.
   - Không gắn file này vào trang vé (ve.html) và trang quét vé (checkin.html).
   - Muốn mở lại bảng chọn: thêm thuộc tính data-do-luong vào một nút hoặc link.
   Sự kiện: đặt vé xong (generate_lead / Lead), bấm nhắn tin hoặc gọi (contact / Contact), chỉ đường (get_directions), gửi đơn ứng tuyển (job_apply), để lại liên hệ ở ô "Báo mình khi có đêm mới" (sign_up / CompleteRegistration).

   Sự kiện chi tiết, chỉ gửi cho Google Analytics, gọi bằng window.hnbDo(tên, {tham số}):
     view_house · click_directions · click_call · click_message · view_menu · change_house · switch_language
     view_event · select_ticket · accept_group_offer · begin_checkout · booking_created · payment_confirmed
     ticket_retrieved · event_notification_signup
     select_visit_mood · view_recommended_house · view_house_detail · select_favorite_house · remove_favorite_house
     menu_search · menu_filter · view_menu_item · save_menu_item · remove_saved_item · share_menu_item
     create_invitation · share_invitation · open_feedback_letter · submit_feedback_letter · click_parking_info
   menu_search chỉ có số kết quả, không có chữ khách gõ. submit_feedback_letter chỉ gửi khi Nhà báo đã nhận thư (cần thu_api trong _config.yml).
   Chỉ gửi đúng tên và tham số có trong hai danh sách DO, THAM_SO bên dưới, thứ khác bị bỏ, để thông tin của khách không lọt vào đây.
   booking_created là vừa giữ chỗ, CHƯA trả tiền. payment_confirmed chỉ có khi Nhà đã xác nhận, mỗi đơn một lần trên một máy. */
(function () {
  "use strict";
  var GA_ID = "G-45PEGP80M3", PIXEL_ID = "2737989836655882", KEY = "hnb_do_luong";
  var live = /^(www\.)?hanoineighbors\.com$/.test(location.hostname);
  var started = false;

  var store = {
    get: function () { try { return localStorage.getItem(KEY); } catch (e) { return null; } },
    set: function (v) { try { localStorage.setItem(KEY, v); } catch (e) { } }
  };

  // Chỉ giữ tham số quảng cáo, bỏ mọi thứ khác (order, t, code...)
  function clean(url) {
    try {
      var u = new URL(url), keep = new URLSearchParams();
      u.searchParams.forEach(function (v, k) { if (/^(utm_\w+|fbclid|gclid)$/.test(k)) keep.append(k, v); });
      u.search = keep.toString(); u.hash = "";
      return u.toString();
    } catch (e) { return ""; }
  }
  function hasPrivate(url) { return /[?&](order|orderId|xem|t|token|code)=/.test(url || ""); }

  function gtag() { window.dataLayer.push(arguments); }
  function script(src) { var s = document.createElement("script"); s.async = true; s.src = src; document.head.appendChild(s); }

  function start() {
    if (started || !live) return;
    started = true;
    window.dataLayer = window.dataLayer || [];
    gtag("js", new Date());
    gtag("config", GA_ID, {
      page_location: clean(location.href),
      page_referrer: document.referrer ? clean(document.referrer) : "",
      allow_google_signals: false,
      allow_ad_personalization_signals: false
    });
    script("https://www.googletagmanager.com/gtag/js?id=" + GA_ID);
    cho.splice(0).forEach(function (x) { hnbDo(x[0], x[1]); });

    // Meta tự gửi kèm địa chỉ trang, nên không tải Pixel khi địa chỉ đang chứa mã đơn
    if (hasPrivate(location.href) || hasPrivate(document.referrer)) return;
    var n = window.fbq = function () { n.callMethod ? n.callMethod.apply(n, arguments) : n.queue.push(arguments); };
    window._fbq = n; n.push = n; n.loaded = true; n.version = "2.0"; n.queue = []; n.disablePushState = true;
    n("set", "autoConfig", false, PIXEL_ID);
    n("init", PIXEL_ID);
    n("track", "PageView");
    script("https://connect.facebook.net/en_US/fbevents.js");
  }

  function track(ga, meta, params) {
    if (!started) return;
    try {
      gtag("event", ga, params || {});
      if (meta && window.fbq && !hasPrivate(location.href)) window.fbq("track", meta, params || {});
    } catch (e) { }
  }

  var DO = /^(view_house|click_directions|click_call|click_message|view_menu|change_house|switch_language|view_event|select_ticket|accept_group_offer|begin_checkout|booking_created|payment_confirmed|ticket_retrieved|event_notification_signup|select_visit_mood|view_recommended_house|view_house_detail|select_favorite_house|remove_favorite_house|menu_search|menu_filter|view_menu_item|save_menu_item|remove_saved_item|share_menu_item|create_invitation|share_invitation|open_feedback_letter|submit_feedback_letter|click_parking_info)$/;
  var THAM_SO = ["house_id", "event_id", "language", "ticket_type", "ticket_quantity", "order_value", "currency", "source_page", "item_id", "category_id", "filter_type", "result_count", "mood_id"];
  var cho = []; // khách đang xem gì lúc chưa trả lời bảng cookie: gửi sau khi đồng ý, bỏ đi nếu không
  function hnbDo(name, p) {
    if (!DO.test(name)) return false;
    if (!started) { if (live && /^view_/.test(name) && cho.length < 10) cho.push([name, p]); return false; }
    var o = { language: document.documentElement.lang === "en" ? "en" : "vi", source_page: location.pathname };
    THAM_SO.forEach(function (k) {
      var v = p && p[k];
      if (typeof v === "number" ? isFinite(v) : typeof v === "string" && /^[\w./+-]{1,60}$/.test(v)) o[k] = v; // chỉ mã ngắn, không có chữ tự do
    });
    try { gtag("event", name, o); return true; } catch (e) { return false; }
  }
  window.hnbDo = hnbDo;

  // Đặt vé xong ở trang Jazz, Countdown: nghe kết quả của lệnh "create", không đổi gì trong luồng đặt vé
  ["JZ_API", "CD_API"].forEach(function (name) {
    var api = window[name];
    if (!api || api.demo || typeof api.post !== "function") return;
    var post = api.post;
    api.post = function (p) {
      var r = post.apply(this, arguments);
      if (p && p.action === "create" && r && r.then) r.then(function (x) {
        if (x && x.ok) track("generate_lead", "Lead", { value: Number(x.amount) || 0, currency: "VND", content_name: name === "JZ_API" ? "Jazz Bên Xóm" : "Countdown 2027" });
      }, function () { });
      return r;
    };
  });

  document.addEventListener("click", function (e) {
    var el = e.target.closest && e.target.closest("a[href],[data-do-luong]");
    if (!el) return;
    if (el.hasAttribute("data-do-luong")) { e.preventDefault(); ask(); return; }
    var h = el.getAttribute("href");
    var nha = el.closest("[data-nha]"), o = nha ? { house_id: nha.getAttribute("data-nha") } : window.EV_SLUG ? { event_id: window.EV_SLUG } : {};
    if (el.hasAttribute("data-mo-thu")) hnbDo("open_feedback_letter", o);
    if (/^https?:\/\/(m\.me|www\.messenger\.com)\//.test(h)) { track("contact", "Contact", { method: "messenger" }); hnbDo("click_message", o); }
    else if (/^tel:/.test(h)) { track("contact", "Contact", { method: "phone" }); hnbDo("click_call", o); }
    else if (/google\.[a-z.]+\/maps|maps\.app\.goo\.gl/.test(h)) { track("get_directions"); hnbDo("click_directions", o); }
  }, true);

  document.addEventListener("hnb:job-apply", function () { track("job_apply"); });
  document.addEventListener("hnb:thu", function () { track("letter_sent"); });
  document.addEventListener("hnb:bao-minh", function () { track("sign_up", "CompleteRegistration", { method: "bao_minh" }); });
  document.addEventListener("hnb:bao-minh", function (e) { hnbDo("event_notification_signup", { event_id: e.detail || "" }); });

  // Khách mở phần gửi xe của một căn nhà ở trang chủ
  document.addEventListener("toggle", function (e) {
    var h = e.target.open && e.target.matches && e.target.matches(".house details") && e.target.closest("[data-nha]");
    if (h) hnbDo("click_parking_info", { house_id: h.getAttribute("data-nha") });
  }, true);

  // Trang chủ: khách dừng ở căn nhà nào · Trang menu: đang xem menu nhà nào
  if ("IntersectionObserver" in window) {
    var io = new IntersectionObserver(function (l) {
      l.forEach(function (x) { if (x.isIntersecting) { io.unobserve(x.target); hnbDo("view_house", { house_id: x.target.closest("[data-nha]").getAttribute("data-nha") }); } });
    }, { threshold: .6 });
    document.querySelectorAll(".house[data-nha] .house-body").forEach(function (e) { io.observe(e); });
  }

  function ask() {
    if (document.getElementById("doLuong")) return;
    var en = document.documentElement.lang === "en";
    var box = document.createElement("div");
    box.id = "doLuong"; box.setAttribute("role", "region"); box.setAttribute("aria-label", en ? "Cookie settings" : "Tuỳ chọn cookie");
    box.innerHTML =
      '<style>#doLuong{position:fixed;z-index:' + (window.JZ_API || window.CD_API ? 19 : 900) + ';left:12px;bottom:calc(12px + env(safe-area-inset-bottom) + var(--thanh-duoi,0px));width:min(380px,calc(100vw - 24px));box-sizing:border-box;' +
      'background:#F7F1E7;color:#3a2c1f;border-radius:14px;padding:14px 16px;box-shadow:0 10px 36px rgba(0,0,0,.32);font:500 13.5px/1.5 Montserrat,"Be Vietnam Pro","Segoe UI",Arial,sans-serif;text-align:left}' +
      '#doLuong p{margin:0 0 10px;color:inherit;font:inherit}#doLuong div{display:flex;gap:8px}' +
      '#doLuong button{flex:1;min-height:44px;border-radius:999px;border:1.5px solid #4A3826;background:transparent;color:#4A3826;font-family:inherit;font-size:14px;font-weight:600;line-height:1;cursor:pointer;padding:0 12px;margin:0}' +
      '#doLuong button[data-v="yes"]{background:#4A3826;color:#F7F1E7}#doLuong button:focus-visible{outline:3px solid #A3855D;outline-offset:2px}</style>' +
      '<p>' + (en ? 'May we use Google and Meta cookies to see how people find us and which ads help? Your name, phone number and email are never sent.' : 'Cho Nhà dùng cookie của Google và Meta để biết khách tìm tới từ đâu và quảng cáo nào có ích nhé? Tên, số điện thoại, email của bạn không bị gửi đi.') + '</p>' +
      '<div><button type="button" data-v="no">' + (en ? "No" : "Không") + '</button><button type="button" data-v="yes">' + (en ? "Agree" : "Đồng ý") + '</button></div>';
    box.addEventListener("click", function (e) {
      var v = e.target.getAttribute && e.target.getAttribute("data-v");
      if (!v) return;
      var was = store.get();
      store.set(v); box.remove();
      if (v === "yes") start();
      else if (was === "yes") forget();
    });
    document.body.appendChild(box);
  }
  document.addEventListener("hnb:lang", function () { var b = document.getElementById("doLuong"); if (b) { b.remove(); ask(); } }); // trang sự kiện đổi tiếng tại chỗ

  // Khách rút lại đồng ý: xoá cookie đo lường rồi tải lại trang để dừng hẳn
  function forget() {
    document.cookie.split(";").forEach(function (c) {
      var k = c.split("=")[0].trim();
      if (/^(_ga|_fbp|_fbc)/.test(k)) ["", ";domain=.hanoineighbors.com"].forEach(function (d) { document.cookie = k + "=;expires=Thu, 01 Jan 1970 00:00:00 GMT;path=/" + d; });
    });
    if (started) location.reload();
  }

  var preview = /[?&]xemcookie=1/.test(location.search); // xem thử bảng chọn ở bản chạy trên máy
  if (store.get() === "yes") start();
  else if (store.get() !== "no" && (live || preview)) setTimeout(ask, 2500);
})();
