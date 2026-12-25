/* Nguồn khách: đoán khách tới trang đặt vé từ đâu, để ghi vào cột "Nguồn khách" của đơn.
   - Chỉ gửi một câu ngắn (vd "Quảng cáo Meta · countdown-31-12") kèm đơn vào Sheet của Nhà. Không lưu mã theo dõi (fbclid, gclid).
   - Nhớ trong tab đang mở (sessionStorage). Chỉ khi khách đã "Đồng ý" ở bảng cookie mới nhớ 7 ngày trên máy (localStorage).
   - Đã tới từ quảng cáo thì giữ là quảng cáo, kể cả khi sau đó mở lại bằng link khác.
   Link quảng cáo cần gắn: ?utm_source=facebook&utm_medium=paid&utm_campaign=<tên>
   Dùng: HNB.nguon() trả về câu mô tả. */
(function () {
  "use strict";
  var HNB = window.HNB = window.HNB || {}, KEY = "hnb_nguon", HAN = 7 * 864e5;
  function get(s) { try { var x = JSON.parse(window[s].getItem(KEY)); return x && typeof x.ten === "string" && Date.now() - x.luc < HAN ? x : null; } catch (e) { return null; } }
  function set(s, x) { try { window[s].setItem(KEY, JSON.stringify(x)); } catch (e) { } }
  function dongY() { try { return localStorage.getItem("hnb_do_luong") === "yes"; } catch (e) { return false; } }
  function chu(v) { return String(v || "").replace(/[^\p{L}\p{N} ._-]/gu, "").trim().slice(0, 40); }

  function doan(href, ref) { // trả về {ten, qc} hoặc null khi không rõ
    var q = new URL(href).searchParams, nguon = chu(q.get("utm_source")).toLowerCase(), kieu = chu(q.get("utm_medium")).toLowerCase(), dot = chu(q.get("utm_campaign"));
    if (q.get("order") || q.get("momo")) return null; // mở lại đơn cũ
    var them = dot ? " · " + dot : "", meta = /^(fb|ig|facebook|instagram|meta)$/.test(nguon);
    if (nguon) {
      if (/^(paid|cpc|ppc|ads?|paid[_-]social)$/.test(kieu)) return { ten: "Quảng cáo " + (meta ? "Meta" : nguon) + them, qc: 1 };
      return { ten: (nguon + (kieu ? " / " + kieu : "")) + them };
    }
    if (q.get("gclid")) return { ten: "Quảng cáo Google", qc: 1 };
    var h = ""; try { h = new URL(ref).hostname; } catch (e) { }
    if (/(^|\.)instagram\.com$/.test(h)) return { ten: "Instagram (link thường)" };
    if (q.get("fbclid") || /(^|\.)(facebook\.com|messenger\.com|fb\.me)$/.test(h)) return { ten: "Facebook, Instagram (link thường)" };
    if (/(^|\.)google\.[a-z.]+$/.test(h)) return { ten: "Tìm trên Google" };
    if (!h || h === location.hostname) return null;
    return { ten: "Trang " + chu(h) };
  }

  var cu = get("sessionStorage") || (dongY() ? get("localStorage") : null), moi = doan(location.href, document.referrer), x = cu;
  if (moi && !(cu && cu.qc && !moi.qc)) x = { ten: moi.ten, qc: moi.qc || 0, luc: Date.now() };
  function nho() { if (!x) return; set("sessionStorage", x); if (dongY()) set("localStorage", x); }
  nho();
  addEventListener("pagehide", nho); // khách bấm Đồng ý sau khi trang đã mở
  HNB.nguon = function () {
    if (x) return x.ten;
    var noiBo = false; try { var r = new URL(document.referrer); noiBo = r.hostname === location.hostname && r.pathname.indexOf("/countdown2027") !== 0; } catch (e) { }
    return noiBo ? "Từ trang khác của hanoineighbors.com" : "Vào thẳng hoặc không rõ";
  };
})();
