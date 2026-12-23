// Trang /menu/: đổi nhà, danh sách món, tờ gấp ba và quyển đồ ăn Big Hug.
(function () {
  var reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  var phone = matchMedia('(max-width: 760px)');
  var bOpen = document.getElementById('btn-open'), bFlip = document.getElementById('btn-flip'), bClose = document.getElementById('btn-close');
  var tabs = [].slice.call(document.querySelectorAll('.tab'));
  var cur = document.querySelector('.house.on');
  var timer = 0;
  var root = document.documentElement, bar = document.querySelector('.mbar');
  function listView() { return root.getAttribute('data-xem') === 'danh-sach'; }
  function sheet() { return cur.querySelector('.sheet'); }
  function table() { return cur.querySelector('.table'); }
  function choose(mode) {
    if (listView()) return;
    // Big Hug: two books on the table; the one you pick comes forward, the other is put away
    cur.setAttribute('data-pick', mode);
    var duo = cur.querySelector('.duo');
    if (duo) duo.hidden = mode !== 'none';
    cur.querySelectorAll('[data-obj]').forEach(function (el) { el.hidden = el.getAttribute('data-obj') !== mode; });
    if (mode !== 'drink' && cur.querySelector('.sheet')) cur.querySelector('.sheet').setAttribute('data-state', 'closed');
    cur.querySelectorAll('.book').forEach(function (b) { if (mode !== 'food') goTo(b, 0, true); });
    fit(); ui();
    if (mode === 'drink') setTimeout(open, reduce ? 0 : 250);
    if (mode === 'food') { var b = cur.querySelector('.book'); bookUi(b); bookCentre(b, false); setTimeout(function () { goTo(b, 1); }, reduce ? 0 : 350); }
  }

  // ---------- the hardcover food book ----------
  function leaves(b) { return [].slice.call(b.querySelectorAll('.leaf')); }
  function loadAround(b, n) {
    b.querySelectorAll('.cover-face, .base .inside').forEach(load);
    leaves(b).forEach(function (lf, j) { if (Math.abs(j - n) <= 2) lf.querySelectorAll('.pg').forEach(load); });
  }
  function load(pg) { if (!pg.style.backgroundImage) pg.style.backgroundImage = 'url("' + pg.getAttribute('data-src') + '")'; }
  function goTo(b, n, instant) {
    var L = leaves(b), N = L.length, was = +b.getAttribute('data-n');
    n = Math.max(0, Math.min(N, n));
    b.classList.remove('backside');
    loadAround(b, n);
    L.forEach(function (lf, j) {
      var f = j < n ? 1 : 0;
      // closing or opening several leaves at once: let them fall one after another
      var d = instant || reduce ? 0 : Math.abs(j - (n > was ? was : n)) * (Math.abs(n - was) > 1 ? 45 : 0);
      lf.style.transitionDelay = d + 'ms';
      lf.style.setProperty('--f', f);
      lf.style.setProperty('--z', (f ? -(j + 1) : (N - j)) * 0.6 + 'px');
    });
    b.setAttribute('data-n', n);
    bookUi(b);
    bookCentre(b, !instant, n < was);
  }
  function bookUi(b) {
    var ctlb = b.closest('.house').querySelector('.bctl'); if (!ctlb) return;
    var n = +b.getAttribute('data-n'), N = leaves(b).length;
    var q = function (k) { return ctlb.querySelector('[data-b="' + k + '"]'); };
    q('open').hidden = n !== 0;
    q('backc').hidden = n !== 0;
    q('backc').textContent = b.classList.contains('backside') ? 'Xem bìa trước' : 'Xem bìa sau';
    q('prev').hidden = n === 0;
    q('next').hidden = n === 0 || n === N;
    q('zoom').hidden = n === 0;
    q('close').hidden = n === 0;
  }
  // phones: the open book is wider than the screen, so we slide to the page being read
  function bookCentre(b, smooth, toRight) {
    var t = b.parentNode; if (!phone.matches) return;
    var bw = b.querySelector('.base').getBoundingClientRect().width;
    var n = +b.getAttribute('data-n');
    var x = n === 0 ? bw / 2 : (toRight ? bw : 0);
    t.classList.toggle('can-scroll', n !== 0);
    t.scrollTo({ left: x, behavior: smooth && !reduce ? 'smooth' : 'auto' });
  }
  var zoom = document.querySelector('.zoom');
  zoom.querySelector('.zoom-x').addEventListener('click', function () { zoom.close(); });
  function zoomOpen(b) {
    var n = +b.getAttribute('data-n'); if (!n) return;
    var L = leaves(b), N = L.length;
    var left = L[n - 1].querySelector('.back').getAttribute('data-src');
    var right = n < N ? L[n].querySelector('.front').getAttribute('data-src') : b.querySelector('.base .front').getAttribute('data-src');
    zoom.querySelector('.zoom-in').innerHTML = '<img src="' + left + '" alt="Trang bên trái"><img src="' + right + '" alt="Trang bên phải">';
    zoom.showModal();
  }
  document.querySelectorAll('.book').forEach(function (b) {
    goTo(b, 0, true);
    b.addEventListener('click', function (e) {
      var n = +b.getAttribute('data-n');
      if (n === 0) { if (!b.classList.contains('backside')) goTo(b, 1); return; }
      var r = b.getBoundingClientRect();
      if (e.clientX > r.left + r.width / 2) goTo(b, n + 1); else goTo(b, n - 1);
    });
    var ctlb = b.closest('.house').querySelector('.bctl');
    ctlb.addEventListener('click', function (e) {
      var k = e.target.closest('button'); if (!k) return;
      var n = +b.getAttribute('data-n'), act = k.getAttribute('data-b');
      if (act === 'open') goTo(b, 1);
      if (act === 'next') goTo(b, n + 1);
      if (act === 'prev') goTo(b, n - 1);
      if (act === 'close') goTo(b, 0);
      if (act === 'zoom') zoomOpen(b);
      if (act === 'backc') { b.classList.toggle('backside'); bookUi(b); }
    });
  });
  addEventListener('keydown', function (e) {
    var b = cur.querySelector('.book'); if (!b || cur.getAttribute('data-pick') !== 'food' || zoom.open) return;
    if (e.key === 'ArrowRight') goTo(b, +b.getAttribute('data-n') + 1);
    if (e.key === 'ArrowLeft') goTo(b, +b.getAttribute('data-n') - 1);
  });
  document.querySelectorAll('.pick').forEach(function (k) { k.addEventListener('click', function () { choose(k.getAttribute('data-pick')); }); });
  function pw() { return cur.querySelector('.pb').getBoundingClientRect().width; }

  // the sheet is as tall as its longest panel, never shorter than the print ratio
  function fit() {
    root.style.setProperty('--bar', bar.offsetHeight - 1 + 'px');
    if (listView()) return;
    tall(); centre(false);
  }
  function tall() {
    if (listView()) return;
    document.querySelectorAll('.sheet').forEach(function (s) {
      s.style.removeProperty('--h');
      var max = 0;
      s.querySelectorAll('.face').forEach(function (f) { max = Math.max(max, f.scrollHeight); });
      if (max > s.getBoundingClientRect().height) s.style.setProperty('--h', Math.ceil(max) + 'px');
    });
  }
  // on a phone, keep the folded menu (the middle panel) in the middle of the screen
  function centre(smooth) {
    if (!phone.matches || !table() || table().hidden) return;
    var st = sheet().getAttribute('data-state'), t = table();
    var x = st === 'open' ? 0 : st === 'flip' ? 0 : pw();
    t.scrollTo({ left: x, behavior: smooth && !reduce ? 'smooth' : 'auto' });
    t.classList.toggle('can-scroll', st === 'open' || st === 'flip');
  }
  var bOther = document.getElementById('btn-other');
  var ctl = document.querySelector('.ctl');
  function ui() {
    var duo = cur.querySelector('.duo');
    var mode = duo ? (cur.getAttribute('data-pick') || 'none') : 'drink';
    ctl.hidden = mode !== 'drink';
    bOther.hidden = !duo || mode === 'none';
    if (duo) bOther.textContent = duo.querySelectorAll('.pick').length > 1 ? 'Chọn quyển khác' : 'Cất menu lại';
    var st = sheet().getAttribute('data-state');
    bOpen.hidden = !(st === 'closed');
    bFlip.hidden = !(st === 'open' || st === 'flip');
    bFlip.textContent = st === 'flip' ? 'Lật lại mặt trong' : 'Lật mặt sau';
    bClose.hidden = st === 'closed';
  }
  function set(st) { sheet().setAttribute('data-state', st); ui(); }
  function open() {
    clearTimeout(timer);
    if (sheet().getAttribute('data-state') !== 'closed') return;
    set('half');                                  // the cover swings open onto the slogan flap
    timer = setTimeout(function () { set('open'); centre(true); }, reduce ? 0 : 780);
  }
  function close() {
    clearTimeout(timer);
    var st = sheet().getAttribute('data-state');
    if (st === 'closed') return;
    var fold = function () {
      centre(true);
      set('half');
      timer = setTimeout(function () { set('closed'); centre(true); }, reduce ? 0 : 700);
    };
    if (st === 'flip') { set('open'); timer = setTimeout(fold, reduce ? 0 : 900); } else fold();
  }
  function flip() {
    var st = sheet().getAttribute('data-state');
    if (st === 'open') set('flip'); else if (st === 'flip') set('open');
    // on a phone the snap follows the panel it was on; bring the reader back to the left edge of what now faces them
    clearTimeout(timer); timer = setTimeout(function () { centre(true); }, reduce ? 0 : 1150);
  }
  bOpen.addEventListener('click', open);
  bClose.addEventListener('click', close);
  bFlip.addEventListener('click', flip);
  document.querySelectorAll('.sheet').forEach(function (s) {
    s.addEventListener('click', function (e) { if (e.target.closest('a')) return; if (s.getAttribute('data-state') === 'closed') open(); });
  });
  // ---------- danh sách món ----------
  var chips = [].slice.call(document.querySelectorAll('.chips'));
  function toTop() {
    // đang đọc giữa danh sách mà đổi nhà: về đầu danh sách của nhà mới
    var y = cur.getBoundingClientRect().top + scrollY - bar.offsetHeight;
    if (scrollY > y) scrollTo({ top: y, behavior: 'instant' });
  }
  var lastSpy = null;
  function spy() {
    if (!listView()) return;
    var line = bar.offsetHeight + 60, on = null, gs = cur.querySelectorAll('.mg');
    gs.forEach(function (g) { if (g.getBoundingClientRect().top <= line) on = g; });
    on = on || gs[0];
    if (innerHeight + scrollY >= cur.getBoundingClientRect().bottom + scrollY && gs[gs.length - 1].getBoundingClientRect().top < innerHeight * .6) on = gs[gs.length - 1];
    if (!on || on === lastSpy) return;
    lastSpy = on;
    chips.forEach(function (c) {
      c.querySelectorAll('a').forEach(function (a) {
        if (a.hash !== '#' + on.id) { a.removeAttribute('aria-current'); return; }
        a.setAttribute('aria-current', 'true');
        a.parentNode.scrollTo({ left: a.offsetLeft - (a.parentNode.clientWidth - a.offsetWidth) / 2, behavior: reduce ? 'auto' : 'smooth' });
      });
    });
  }
  chips.forEach(function (c) {
    c.addEventListener('click', function (e) {
      var a = e.target.closest('a'); if (!a) return;
      e.preventDefault();
      if (M.boLoc) M.boLoc(); // nhóm món có thể đang ẩn vì khách đang lọc
      document.getElementById(a.hash.slice(1)).scrollIntoView({ behavior: reduce ? 'auto' : 'smooth' });
      try { history.replaceState(null, '', a.hash); } catch (x) {}
    });
  });
  var tick = false;
  addEventListener('scroll', function () { if (!tick) { tick = true; requestAnimationFrame(function () { tick = false; spy(); }); } }, { passive: true });
  function view(v) {
    if (v === 'danh-sach') { clearTimeout(timer); choose('none'); }
    root.setAttribute('data-xem', v);
    if (v === 'to-gap') { choose('none'); }
    fit(); ui(); lastSpy = null; spy();
    scrollTo({ top: 0, behavior: 'instant' });
  }
  document.querySelectorAll('.swap[data-to]').forEach(function (b) { b.addEventListener('click', function () {
    view(b.getAttribute('data-to'));
    try { sessionStorage.setItem('hnb_xem', b.getAttribute('data-to')); } catch (e) {}
  }); });

  // Món (#nt/hot-chick-burger), ô tìm và danh sách đã lưu nằm ở tim-mon.js, gắn vào đây qua window.hnbMenu
  var MA = /^#(tt|nt|hc)([-\/]|$)/, goc = tabs[0].getAttribute('data-h');
  if (window.hnbNho && window.hnbNho.nha()) goc = window.hnbNho.nha(); // khách nhờ nhớ một căn nhà: /menu/ mở nhà đó. Link có # luôn được ưu tiên
  var M = window.hnbMenu = { nha: function () { return document.querySelector('.tab[aria-selected="true"]').getAttribute('data-h'); }, doi: function (h, push) { pick(document.querySelector('.tab[data-h="' + h + '"]'), push); }, xem: view, danhSach: listView, bar: bar, khiDoi: null, mo: null, boLoc: null, viTri: null };

  function track(name) { if (window.hnbDo) window.hnbDo(name, { house_id: cur.getAttribute('data-nha') }); } // đo lường, xem do-luong.js
  function pick(t, push) {
      if (t.getAttribute('aria-selected') === 'true') return;
      clearTimeout(timer);
      sheet().setAttribute('data-state', 'closed');
      cur.hidden = true; cur.classList.remove('on');
      tabs.forEach(function (o) { o.setAttribute('aria-selected', String(o === t)); });
      cur = document.getElementById(t.getAttribute('aria-controls'));
      cur.hidden = false; cur.classList.add('on');
      chips.forEach(function (c) { c.hidden = c.getAttribute('data-for') !== t.getAttribute('data-h'); });
      if (push && listView()) toTop();
      spy();
      sheet().setAttribute('data-state', 'closed');
      if (cur.querySelector('.duo')) choose('none');
      fit(); ui();
      if (M.khiDoi) M.khiDoi();
      if (push) try { history.pushState(null, '', '#' + t.getAttribute('data-h')); } catch (e) {}
      if (push) { track('change_house'); track('view_menu'); }
  }
  tabs.forEach(function (t) { t.addEventListener('click', function () { pick(t, true); }); });
  // /menu/#tt, #nt, #hc mở đúng nhà; #nt-mon-no mở đúng nhà và cuộn tới nhóm món.
  // Không có # thì là căn nhà khách nhờ nhớ, chưa nhờ thì căn nhà đầu tiên (dùng cả khi khách bấm Back về đầu trang).
  function tabOf(hash) { return document.querySelector('.tab[data-h="' + (MA.test(hash) ? hash.slice(1, 3) : goc) + '"]'); }
  function group(hash) { var g = hash.length > 3 && document.getElementById(hash.slice(1)); return g && g.classList.contains('mg') ? g : null; }
  pick(tabOf(location.hash), false);
  // Back, Forward, hoặc sửa # trên thanh địa chỉ: mở lại đúng nhà của địa chỉ đó
  addEventListener('popstate', function (e) {
    var h = location.hash, g = group(h);
    if (h && !MA.test(h)) { if (M.mo) M.mo(h); return; }
    pick(tabOf(h), false);
    if (e.hnbHop) scrollTo({ top: e.hnbY, behavior: 'instant' }); // vừa đóng một món: về đúng chỗ đang đọc
    if (h.charAt(3) === '/') { if (M.mo) M.mo(h); return; }
    if (e.hnbHop) return;
    if (h === '#nt-do-an') choose('food');
    if (g && listView()) g.scrollIntoView(); else if (listView()) toTop();
  });
  // Nút đổi tiếng (site.js) hỏi: khách đang xem nhà nào, nhóm món nào?
  window.hnbViTri = function () {
    var v = M.viTri && M.viTri(); if (v) return v;
    var h = '#' + document.querySelector('.tab[aria-selected="true"]').getAttribute('data-h');
    if (!listView()) return cur.getAttribute('data-pick') === 'food' ? '#nt-do-an' : h;
    return lastSpy && cur.contains(lastSpy) && lastSpy !== cur.querySelector('.mg') ? '#' + lastSpy.id : h;
  };
  bOther.addEventListener('click', function () { choose('none'); });
  // /menu/#nt-do-an mở quyển đồ ăn Big Hug (danh sách của Big Hug vốn bắt đầu bằng đồ ăn)
  if (location.hash === '#nt-do-an') { var ntTab = document.querySelector('.tab[data-h="nt"]'); if (ntTab) { pick(ntTab, false); choose('food'); } }
  track('view_menu');
  addEventListener('resize', fit);
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(fit);
  addEventListener('load', fit);
  document.querySelectorAll('.sheet .art').forEach(function (i) { i.addEventListener('load', tall); }); // hình vẽ cuối cột tải sau, tải xong thì đo lại để không bị cắt chân
  fit(); ui(); spy();
  var target = listView() && group(location.hash);
  if (target) target.scrollIntoView();
})();
