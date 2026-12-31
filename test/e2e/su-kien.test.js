/* Trạng thái sự kiện (Task 07), báo mình, Drag Brunch, tìm lại vé ở trang danh sách.
   Chạy: jekyll build --config _config.yml,test/ngay.yml -d /tmp/hnb-site && node test/e2e/su-kien.test.js */
const { run, O } = require('./may.js');
const MO = '2026-12-23T10:00:00+07:00';
run('Trạng thái sự kiện', async (ok, start) => {
  const m = await start(), S = m.S;
  const the = (p, slug) => p.evaluate(s => { const c = document.querySelector('.ev[data-slug="' + s + '"]'); if (!c) return null; const q = r => c.querySelector('[data-role=' + r + ']').textContent; return { st: c.dataset.state, tag: q('tag'), cta: q('cta'), when: q('when'), href: c.querySelector('.ev-cta').getAttribute('href'), past: !!c.closest('[data-ev-list=past]') }; }, slug);
  const mo = async (url, now, o = {}) => { const p = await m.page({ mobile: true, consent: 'no', now, ...o }); await p.goto_(url); await p.evaluate(async () => { for (let y = 0; y < document.body.scrollHeight; y += 500) { scrollTo(0, y); await new Promise(r => setTimeout(r, 30)); } }); await p.waitForTimeout(250); return p; };

  let p = await mo('/events/', MO);
  let c = await the(p, 'countdown2027'); ok(c.st === 'open' && c.cta === 'Đặt vé' && c.href === '/events/countdown2027/', 'đang mở bán', c);
  let d = await the(p, 'dragbrunch'); ok(d.st === 'none' && d.cta === 'Báo mình khi có lịch' && d.tag === 'Chưa có lịch mới', 'Drag Brunch chưa có lịch', d);
  let h = await the(p, 'backtowonderlands2026'); ok(h.st === 'past' && h.cta === 'Xem lại sự kiện' && h.past, 'Halloween đã qua', h);
  // bấm "Báo mình" ở thẻ Drag Brunch: tới ô để lại liên hệ, ghi đúng sự kiện
  await p.click('.ev[data-slug=dragbrunch] .ev-cta'); await p.waitForTimeout(200);
  ok(await p.evaluate(() => document.activeElement.closest('#bao-minh') !== null), 'con trỏ vào ô báo mình');
  ok(/Dập Dìu Drag Brunch/.test(await p.textContent('#bao-minh .bm-qt')), 'nói rõ sự kiện đang hỏi');
  await p.fill('#bm0t', 'Khách thử'); await p.fill('#bm0l', '0912 345 678'); await p.click('#bao-minh button[type=submit]'); await p.waitForSelector('#bao-minh .bm-done:not([hidden])');
  const f = S.hits.filter(x => /docs\.google\.com/.test(x.url)).pop(); ok(f && /quan t%C3%A2m|quan\+t%C3%A2m/.test(f.post) && /Drag\+Brunch/.test(f.post), 'form ghi sự kiện khách quan tâm', f && f.post);
  // sắp hết, hết vé
  S.gas.cd.setCfg('SO_CHO', 80);
  for (const [left, door, st, cta, tag] of [[9, 29, 'low', 'Đặt vé', 'Còn 9 chỗ'], [0, 20, 'door', 'Xem vé tại điểm', 'Còn 20 chỗ tại điểm'], [0, 0, 'full', 'Báo mình khi có đêm mới', 'Hết vé']]) {
    const g = S.gas.cd.g, p2 = await m.page({ mobile: true, consent: 'no', now: MO });
    const that = S.gas.cd.get; S.gas.cd.get = q => { const r = that.call(S.gas.cd, q); if (r.seats) { r.seats.left = left; r.seats.doorLeft = door; } return r; };
    await p2.goto_('/events/'); await p2.locator('.ev[data-slug=countdown2027]').scrollIntoViewIfNeeded(); await p2.waitForTimeout(400); const x = await the(p2, 'countdown2027'); ok(x.st === st && x.cta === cta && x.tag === tag, 'còn ' + left + ' chỗ, tại điểm ' + door, x);
    await p2.goto_('/'); await p2.locator('.soon').scrollIntoViewIfNeeded(); await p2.waitForTimeout(400); const y = await the(p2, 'countdown2027'); ok(y.st === st && y.cta === cta, 'trang chủ, còn ' + left + ' chỗ', y);
    S.gas.cd.get = that;
  }
  // đóng bán trước, đã qua
  p = await mo('/events/', '2026-12-24T19:00:00+07:00'); let j = await the(p, 'jazzbenxom2026'); ok(j.st === 'closed' && j.cta === 'Hỏi chỗ còn lại', 'Jazz sau 18:00 ngày 24.12', j);
  p = await mo('/events/', '2026-12-30T09:00:00+07:00'); c = await the(p, 'countdown2027'); ok(c.st === 'door' && c.tag === 'Còn 100 chỗ tại điểm' && /#ve$/.test(c.href), 'Countdown đã đóng bán trước, còn chỗ thừa bán tại điểm', c);
  S.fail = () => 'abort'; p = await mo('/events/', '2026-12-30T09:00:00+07:00'); S.fail = null; c = await the(p, 'countdown2027'); ok(c.st === 'closed' && c.cta === 'Xem thông tin vé tại cửa' && /#ve$/.test(c.href), 'đóng bán trước mà mất mạng: không đoán số chỗ', c); p = await mo('/events/', '2026-12-30T09:00:00+07:00');
  j = await the(p, 'jazzbenxom2026'); ok(j.past && j.cta === 'Xem lại sự kiện', 'Jazz chuyển sang Đã diễn ra', j);
  p = await mo('/', '2027-01-01T03:00:00+07:00'); ok(await p.locator('.soon').isHidden(), 'trang chủ ẩn mục Sắp diễn ra khi không còn đêm nào');
  // máy khách ở múi giờ khác vẫn đúng
  p = await mo('/en/events/', '2026-12-24T17:30:00+07:00', { tz: 'America/New_York', locale: 'en-US' }); j = await the(p, 'jazzbenxom2026'); ok(j.st === 'open' && j.cta === 'Get tickets' && j.href === '/events/jazzbenxom2026/?lang=en', 'EN, khách ở New York, 17:30 Hà Nội vẫn mở', j);
  d = await the(p, 'dragbrunch'); ok(d.cta === 'Tell me when dates open', 'EN Drag Brunch', d);
  // có lịch Drag Brunch
  S.dd = { ok: true, events: [{ id: '2027-01-17', date: '2027-01-17', status: 'open', label: 'Brunch tháng 1' }, { id: '2027-02-21', date: '2027-02-21', status: 'coming_soon', label: 'Brunch tháng 2' }], menus: [], confirmed: [], pending: [] };
  p = await mo('/events/', MO); d = await the(p, 'dragbrunch'); ok(d.st === 'open' && d.cta === 'Xem lịch' && /17\/1\/2027/.test(d.when), 'Drag Brunch có lịch', d);
  S.dd.events.shift(); p = await mo('/events/', MO); d = await the(p, 'dragbrunch'); ok(d.st === 'soon' && d.cta === 'Nhắc mình khi mở bán', 'Drag Brunch sắp mở', d);
  // mạng lỗi: không vỡ, không hứa điều chưa biết
  S.fail = () => 'abort'; p = await mo('/events/', MO); c = await the(p, 'countdown2027'); d = await the(p, 'dragbrunch'); ok(c.cta === 'Đặt vé' && d.cta === 'Xem lịch', 'mất mạng', [c, d]); S.fail = null;

  // trang Drag Brunch
  S.dd = { ok: true, events: [{ id: '2026-06-07', date: '2026-06-07', status: 'open', label: 'Cũ' }], menus: [], confirmed: [], pending: [] };
  p = await m.page({ mobile: true, consent: 'no', now: MO, reduce: false }); await p.goto_('/events/dragbrunch/?lang=en&intro=1'); await p.waitForSelector('.dbi-cta', { state: 'attached', timeout: 20000 });
  await p.waitForFunction(() => /Tell me/.test(document.querySelector('.dbi-cta').textContent), null, { timeout: 10000 }).catch(() => { }); ok(/Tell me when dates open/.test(await p.textContent('.dbi-cta')), 'intro EN không còn mời đặt chỗ', await p.textContent('.dbi-cta'));
  p = await m.page({ mobile: true, consent: 'no', now: MO }); await p.goto_('/en/events/'); await p.goto_('/events/dragbrunch/'); await p.waitForSelector('#date-grid a', { timeout: 20000 });
  ok(await p.evaluate(() => document.documentElement.lang) === 'en', 'từ /en/events/ sang thì là tiếng Anh'); ok(await p.getAttribute('#date-grid a', 'href') === '/en/events/?quan-tam=dragbrunch#bao-minh', 'chưa có lịch thì mời để lại liên hệ');
  ok(await p.isVisible('#check-code'), 'vẫn tra cứu mã đặt chỗ được'); await p.click('#lang-toggle'); ok(!/lang=/.test(p.url()) && await p.getAttribute('#date-grid a', 'href') === '/events/?quan-tam=dragbrunch#bao-minh', 'đổi về tiếng Việt');
  await p.click('#date-grid a'); await p.waitForSelector('#bao-minh .bm-qt'); ok(/Drag Brunch/.test(await p.textContent('#bao-minh .bm-qt')), 'sang trang danh sách vẫn nhớ sự kiện');

  // tìm lại vé ở trang danh sách
  p = await mo('/events/', MO); await p.evaluate(() => scrollTo(0, 0)); await p.click('.tim-ve'); await p.waitForSelector('#tvEmail'); ok(await p.locator('.tv-dem').count() === 2, 'chọn đêm Jazz hoặc Countdown');
  await p.click('.tv-dem:nth-of-type(2)'); await p.waitForSelector('#tvEmail'); const n = S.calls.length; await p.fill('#tvEmail', 'khong@co.vn'); await p.click('.tv [type=submit]'); await p.waitForSelector('.tv [data-lai]');
  ok(S.calls.slice(n).some(x => x.k === 'cd' && x.action === 'lookup'), 'hỏi đúng backend của đêm đã chọn'); await p.keyboard.press('Escape'); ok(await p.evaluate(() => document.activeElement.className) === 'tim-ve', 'đóng lại thì con trỏ về nút cũ');
  ok.eq(S.errors, [], 'không có lỗi console'); ok.eq([...new Set(S.missing)], [], 'không thiếu file');
});
