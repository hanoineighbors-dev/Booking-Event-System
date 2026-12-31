/* tim-mon.js: tìm món, lọc món, xem kỹ một món và "Mấy món mình thích" ở trang /menu/. Cần nho.js, hop.js, menu.js nạp trước.
   Tên, giá, thành phần đọc từ chính danh sách trên trang (sinh ra từ _data/menu.yml), nên không có giá nào ghi lại ở đây.
   Link một món: /menu/#nt/hot-chick-burger · danh sách đã lưu: /menu/#mon-minh-thich
   Chữ khách gõ để tìm không được gửi đi đâu, công cụ đo lường chỉ nhận số kết quả. */
(function () {
  "use strict";
  var M = window.hnbMenu, NHO = window.hnbNho, HOP = window.hnbHop, dl = document.querySelector("[data-menu-dl]");
  if (!M || !dl) return;
  var DL = JSON.parse(dl.textContent), T = DL.chu, EN = document.documentElement.lang === "en";
  var $ = function (s, g) { return (g || document).querySelector(s); }, $$ = function (s, g) { return [].slice.call((g || document).querySelectorAll(s)); };
  var LUU = "#mon-minh-thich";
  function doLuong(ten, p) { if (window.hnbDo) window.hnbDo(ten, p); }
  function el(the, lop, chu) { var e = document.createElement(the); if (lop) e.className = lop; if (chu != null) e.textContent = chu; return e; }
  function dien(s, o) { return s.replace(/\{(\w+)\}/g, function (x, k) { return o[k] == null ? x : o[k]; }); }

  /* ---------- Đọc danh sách trên trang ---------- */
  function khongDau(s) { return s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[đĐ]/g, "d").toLowerCase(); }
  function thuong(s) { return s.normalize("NFC").toLowerCase(); }
  function tu(s) { return s.split(/[^\p{L}\p{N}]+/u).filter(Boolean); }
  var TU_DIEN = Object.keys(DL.dich).sort(function (a, b) { return b.length - a.length; }).map(function (k) { return [new RegExp("(^|[^a-zà-ỹ])" + k.replace(/[.*+?^${}()|[\]\\]/g, "\\$&") + "(?![a-zà-ỹ])", "g"), DL.dich[k]]; });
  function sangViet(s) { var o = []; s = s.toLowerCase(); TU_DIEN.forEach(function (d) { var moi = s.replace(d[0], "$1|"); if (moi !== s) { s = moi; o.push(d[1]); } }); return o.join(" "); }
  var MON = $$(".mi").map(function (li) {
    var g = li.closest(".mg"), goi = $(".goi", li), ten = $("b a", li).textContent.replace(goi ? goi.textContent : "", "").trim(), phu = $(".phu", li), ta = $(".ta", li);
    var chu = [ten, phu ? phu.textContent : "", ta ? ta.textContent : "", $("h3", g).textContent];
    chu.push(sangViet(ten + ", " + chu[2]));
    var t = tu(thuong(chu.join(" ")));
    return { li: li, g: g, h: g.id.slice(0, 2), m: li.getAttribute("data-mon"), ten: ten, gia: $("i", li).textContent, loai: li.getAttribute("data-loai").split(" "), dau: t, tron: t.map(khongDau) };
  });
  function tim1(h, m) { return MON.filter(function (x) { return x.h === h && x.m === m; })[0]; }
  function tenNha(h) { return DL.nha[h].ten; }

  /* ---------- Tìm và lọc ---------- */
  var khung = $("[data-m-tim]"), o = $("#timMon"), xoa = $("[data-xoa-tim]"), bao = $("[data-m-bao]"), sang = $("[data-m-sang]"), nutLoc = $$("[data-loc]"), loc = null, choDo;
  function khop(ds, chu) { // mọi chữ khách gõ phải là đầu của một chữ trong món. Gõ có dấu thì ưu tiên đúng dấu ("bơ" khác "bò")
    var q = tu(thuong(chu)); if (!q.length) return ds;
    function theo(k, qq) { return ds.filter(function (x) { return qq.every(function (w) { return x[k].some(function (v) { return v.indexOf(w) === 0; }); }); }); }
    var co = q.some(function (w) { return khongDau(w) !== w; }), r = co ? theo("dau", q) : [];
    return r.length ? r : theo("tron", q.map(khongDau));
  }
  function loc1(x) { return !loc || x.loai.indexOf(loc) > -1; }
  function dangTim() { return !!(tu(o.value).length || loc); }
  function ve() {
    var h = M.nha(), nha = MON.filter(function (x) { return x.h === h; }), hop = khop(MON.filter(loc1), o.value), day = hop.filter(function (x) { return x.h === h; }), dang = dangTim();
    nutLoc.forEach(function (b) { // chỉ hiện bộ lọc có món ở căn nhà này
      var l = b.getAttribute("data-loc"), n = nha.filter(function (x) { return x.loai.indexOf(l) > -1; }).length;
      b.hidden = (!n || n === nha.length) && l !== loc; b.setAttribute("aria-pressed", String(l === loc));
    });
    nha.forEach(function (x) { x.li.hidden = dang && day.indexOf(x) < 0; });
    $$("#m-" + h + " .mg").forEach(function (g) { g.hidden = dang && !$(".mi:not([hidden])", g); });
    $("#m-" + h).classList.toggle("dang-tim", dang);
    $("[data-tim-nhan]").textContent = dien(T.tim_nhan, { nha: tenNha(h) });
    xoa.hidden = !o.value;
    sang.textContent = "";
    if (!dang) { bao.textContent = ""; return 0; }
    if (day.length) bao.textContent = dien(T.co_n, { n: day.length, nha: tenNha(h) });
    else {
      var khac = Object.keys(DL.nha).map(function (k) { return [k, hop.filter(function (x) { return x.h === k; }).length]; }).filter(function (x) { return x[1]; });
      bao.textContent = khac.length ? dien(T.khong_co, { nha: tenNha(h) }) : T.khong_dau;
      khac.forEach(function (x) {
        var b = el("button", "m-sang-nut", dien(T.sang, { n: x[1], nha: tenNha(x[0]) })); b.type = "button";
        b.addEventListener("click", function () { M.doi(x[0], true); if (o.value) o.focus({ preventScroll: true }); });
        sang.appendChild(b);
      });
    }
    return day.length;
  }
  function boLoc() { if (!dangTim()) return; o.value = ""; loc = null; ve(); }
  M.boLoc = boLoc;
  M.khiDoi = function () { if (loc && !MON.some(function (x) { return x.h === M.nha() && x.loai.indexOf(loc) > -1; }) && !o.value) loc = null; ve(); };
  o.addEventListener("input", function () {
    if (o.value && !M.danhSach()) M.xem("danh-sach"); // đổi tiếng giữ lại chữ đang tìm: đang ở tờ giấy thì sang danh sách để thấy kết quả
    var n = ve(); clearTimeout(choDo);
    if (tu(o.value).length) choDo = setTimeout(function () { doLuong("menu_search", { house_id: DL.nha[M.nha()].id, result_count: n }); }, 1000);
  });
  o.addEventListener("keydown", function (e) { if (e.key === "Enter") { e.preventDefault(); o.blur(); } if (e.key === "Escape" && o.value) { e.preventDefault(); o.value = ""; ve(); } });
  xoa.addEventListener("click", function () { o.value = ""; ve(); o.focus(); });
  nutLoc.forEach(function (b) {
    b.addEventListener("click", function () {
      var l = b.getAttribute("data-loc"); loc = loc === l ? null : l;
      var n = ve(); if (loc) doLuong("menu_filter", { house_id: DL.nha[M.nha()].id, filter_type: l, result_count: n });
    });
  });
  $$("[data-toi-tim]").forEach(function (b) {
    b.addEventListener("click", function () {
      if (!M.danhSach()) M.xem("danh-sach");
      var y = khung.getBoundingClientRect().top + scrollY - M.bar.offsetHeight - 4;
      scrollTo({ top: y, behavior: "instant" }); o.focus({ preventScroll: true });
    });
  });
  ve();

  if (!HOP || !$("[data-ct]").showModal) return; // trình duyệt quá cũ: vẫn đọc và tìm được, chỉ không có trang món

  /* ---------- Gửi link một món ---------- */
  function chep(link, bao) {
    function tay() { bao.textContent = T.chep_tay + " " + link; }
    if (!navigator.clipboard) return tay();
    navigator.clipboard.writeText(link).then(function () { bao.textContent = T.da_chep; }, tay);
  }
  function gui(x, bao) {
    var link = location.origin + location.pathname + "#" + x.h + "/" + x.m, chu = dien(T.gui_chu, { mon: x.ten, nha: tenNha(x.h) });
    doLuong("share_menu_item", { house_id: DL.nha[x.h].id, item_id: x.m });
    if (navigator.share) navigator.share({ title: chu, text: chu, url: link }).catch(function (e) { if (!e || e.name !== "AbortError") chep(link, bao); });
    else chep(link, bao);
  }
  function nut(lop, chu) { var b = el("button", lop, chu); b.type = "button"; return b; }

  /* ---------- Xem kỹ một món ---------- */
  var ct = $("[data-ct]"), trong = $("[data-ct-in]"), dangXem = null;
  function dung(x) {
    var li = x.li, ghi = DL.ghi[x.m] || {}, id = "#" + x.h + "/" + x.m, t = {};
    ["phu", "ta", "nd", "them", "nhan", "goi"].forEach(function (k) { var e = $("." + k, li); t[k] = e && e.textContent; });
    dangXem = x; trong.textContent = "";
    var anh = $("img", li);
    if (anh) { var a = el("img", "ct-anh"); a.src = anh.src; a.alt = ""; a.width = a.height = 264; trong.appendChild(a); }
    var h = el("h2", "", x.ten); h.id = "ctTen"; h.tabIndex = -1; h.setAttribute("autofocus", ""); trong.appendChild(h);
    if (t.phu) trong.appendChild(el("p", "ct-phu", t.phu));
    trong.appendChild(el("p", "ct-gia", dien(T.gia_o, { gia: x.gia, nha: tenNha(x.h) })));
    if (ghi.vi) trong.appendChild(el("p", "ct-vi", ghi.vi));
    if (t.goi) trong.appendChild(el("em", "goi", t.goi));
    if (t.nhan) trong.appendChild(el("p", "ct-nhan", t.nhan));
    var d = el("dl");
    function muc(ten, chu) { if (!chu) return; var o = el("div"); o.appendChild(el("dt", "", ten)); [].concat(chu).forEach(function (c) { o.appendChild(typeof c === "string" ? el("dd", "", c) : c); }); d.appendChild(o); }
    muc(T.thanh_phan, [t.ta, t.nd, t.them].filter(Boolean).length ? [t.ta, t.nd, t.them].filter(Boolean) : null);
    var note = $(".mg-note", x.g), ly = [];
    if (note) ly.push(note.textContent);
    if (ghi.luu_y && (!ghi.luu_y_nha || ghi.luu_y_nha === x.h)) ly.push(ghi.luu_y);
    muc(T.luu_y, ly.length ? ly : null);
    muc(T.co_o, MON.filter(function (y) { return y.m === x.m; }).map(function (y) {
      var dd = el("dd"); if (y === x) { dd.textContent = tenNha(y.h) + ", " + y.gia + " (" + T.dang_xem + ")"; return dd; }
      var a = el("a", "", tenNha(y.h) + ", " + y.gia); a.href = "#" + y.h + "/" + y.m;
      a.addEventListener("click", function (e) { e.preventDefault(); M.doi(y.h, false); try { history.replaceState(history.state, "", a.hash); } catch (z) { } dung(y); $("h2", trong).focus(); });
      dd.appendChild(a); return dd;
    }));
    trong.appendChild(d);
    var hang = el("div", "ct-nut"), bLuu = nut("btn dark"), bGui = nut("btn line", T.gui), st = el("p", "ct-bao"); st.setAttribute("role", "status");
    function veLuu() { var co = NHO.coMon(x.h, x.m); bLuu.textContent = co ? T.da_luu : T.luu; bLuu.setAttribute("aria-pressed", String(co)); }
    bLuu.addEventListener("click", function () { var moi = NHO.doiMon(x.h, x.m); veLuu(); st.textContent = moi && !NHO.ben ? T.khong_nho : ""; doLuong(moi ? "save_menu_item" : "remove_saved_item", { house_id: DL.nha[x.h].id, item_id: x.m }); });
    bGui.addEventListener("click", function () { gui(x, st); });
    if (NHO) { veLuu(); hang.appendChild(bLuu); }
    hang.appendChild(bGui); trong.appendChild(hang); trong.appendChild(st);
    trong.appendChild(el("p", "ct-nho", T.di_ung));
    ct.scrollTop = 0;
    doLuong("view_menu_item", { house_id: DL.nha[x.h].id, item_id: x.m, category_id: x.g.id.slice(3) });
    return id;
  }
  function moMon(x, san) { dung(x); HOP.mo(ct, san ? { san: true, ve: "#" + x.h } : { url: "#" + x.h + "/" + x.m }); $("h2", trong).focus({ preventScroll: true }); }
  ct.addEventListener("hnb:dong", function () { dangXem = null; });
  document.addEventListener("click", function (e) {
    var a = e.target.closest && e.target.closest('.mi a'); if (!a || e.ctrlKey || e.metaKey || e.shiftKey || e.button) return;
    var p = a.hash.slice(1).split("/"), x = tim1(p[0], p[1]); if (!x) return;
    e.preventDefault(); moMon(x);
  });

  /* ---------- "Mấy món mình thích" ---------- */
  var luu = $("[data-luu]"), dsLuu = $("[data-luu-ds]"), baoLuu = $("[data-luu-bao]");
  function veDs() {
    var ds = NHO.mon(), nq = NHO.nha(), pNha = $("[data-luu-nha]");
    dsLuu.textContent = "";
    ds.forEach(function (d) {
      var x = tim1(d.h, d.m), li = el("li"), ten = x ? x.ten : DL.an[d.h + "/" + d.m] || T.mon_cu;
      if (x) { var a = el("a", "luu-ten", ten); a.href = "#" + d.h + "/" + d.m; a.addEventListener("click", function (e) { e.preventDefault(); M.doi(x.h, false); moMon(x); }); li.appendChild(a); li.appendChild(el("i", "", x.gia)); }
      else li.appendChild(el("span", "luu-ten", ten));
      li.appendChild(el("span", "luu-o", tenNha(d.h) + (x ? "" : ". " + T.het)));
      var n = el("span", "luu-nut");
      if (x) { var g = nut("ct-chu", T.gui); g.setAttribute("aria-label", T.gui + ": " + ten); g.addEventListener("click", function () { gui(x, baoLuu); }); n.appendChild(g); }
      var b = nut("ct-chu", T.bo_luu); b.setAttribute("aria-label", T.bo_luu + ": " + ten);
      b.addEventListener("click", function () { NHO.doiMon(d.h, d.m); doLuong("remove_saved_item", { house_id: DL.nha[d.h].id, item_id: d.m }); $("#luuTen").focus(); });
      n.appendChild(b); li.appendChild(n); dsLuu.appendChild(li);
    });
    $("[data-luu-trong]").hidden = !!ds.length;
    pNha.hidden = !nq; pNha.textContent = "";
    if (nq) {
      pNha.appendChild(el("span", "", dien(DL.nho.loi_tat, { nha: tenNha(nq) })));
      var bo = nut("ct-chu", DL.nho.bo); bo.addEventListener("click", function () { NHO.datNha(null); doLuong("remove_favorite_house", { house_id: DL.nha[nq].id }); $("#luuTen").focus(); }); pNha.appendChild(bo);
    }
    $("[data-xoa-het]").hidden = !ds.length && !nq; $("[data-khong-nho]").hidden = NHO.ben;
    $$("[data-dem-luu]").forEach(function (s) { s.textContent = ds.length ? "(" + ds.length + ")" : ""; });
    $$("[data-mo-luu]").forEach(function (s) { s.hidden = !ds.length && !nq; });
  }
  if (NHO) {
    $("[data-xoa-het]").addEventListener("click", function () { NHO.xoaHet(); baoLuu.textContent = T.da_xoa; $("#luuTen").focus(); });
    $$("[data-mo-luu]").forEach(function (b) { b.addEventListener("click", function () { baoLuu.textContent = ""; veDs(); HOP.mo(luu, { url: LUU }); }); });
    document.addEventListener("hnb:nho", veDs);
    addEventListener("storage", function (e) { if (e.key === "hnb_nho") veDs(); });
    veDs();
  }

  /* ---------- Mở bằng link, Back và Forward ---------- */
  M.mo = function (h, dau) {
    if (h === LUU && NHO) { veDs(); HOP.mo(luu, { san: true, ve: "#" + M.nha() }); return; }
    var p = h.slice(1).split("/"); if (p.length !== 2) return;
    var x = tim1(p[0], p[1]);
    if (x) { if (dau && M.danhSach()) x.li.scrollIntoView({ block: "center", behavior: "instant" }); moMon(x, true); return; }
    try { history.replaceState(null, "", "#" + p[0]); } catch (e) { }
    if (!M.danhSach()) M.xem("danh-sach");
    bao.textContent = T.het_link;
  };
  M.viTri = function () { return HOP.dang === ct && dangXem ? "#" + dangXem.h + "/" + dangXem.m : HOP.dang === luu ? LUU : ""; };
  if (location.hash === LUU || location.hash.charAt(3) === "/") M.mo(location.hash, true);
})();
