/* Còn vé, còn chỗ tại điểm, hết vé: web tự đổi theo Google Sheet, không sửa code. Khách đã đặt vẫn xem, tìm lại và nhận vé.
   Chạy: jekyll build --config _config.yml,test/ngay.yml -d /tmp/hnb-site && node test/e2e/het-ve.test.js */
const { run } = require('./may.js');
const U = '/events/countdown2027/', A = process.env.ANH, SAU = '2026-12-31T12:00:00+07:00';
run('Countdown: tình trạng vé theo dữ liệu', async (ok, start) => {
  const m = await start(), G = m.S.gas.cd, buyer = { name: 'Khách Cũ', phone: '0912345678', email: 'cu@example.com', note: '' };
  const cho = G.call({ action: 'create', buyer, items: { ve: 2 }, key: 'k'.repeat(32) });
  const S = (online, cua) => { G.setCfg('SO_CHO', online); G.setCfg('SO_CHO_CUA', cua); }; // đã giữ 2 chỗ
  // chữ khách đang nhìn thấy trên trang vé (mở hết câu hỏi để đọc cả phần Hỏi nhanh)
  const chu = p => p.evaluate(() => { document.querySelectorAll('details').forEach(d => d.open = true); const s = q => [...document.querySelectorAll(q)].filter(e => e.offsetParent).map(e => e.innerText.replace(/\s+/g, ' ').trim()).join(' | '); return { st: document.body.dataset.ve, top: s('#topCta'), hero: s('#heroCta'), sub: s('.tp-head .sub'), box: s('#closedBox'), slot: s('#slotLeft'), a3: s('[data-i18n^=a3]'), hoi: document.querySelectorAll('details').length - [...document.querySelectorAll('details')].filter(e => !e.offsetParent).length }; });
  const mo = async (q, o = {}) => { const p = await m.page({ mobile: true, consent: 'no', ...o }); await p.goto_(U + q); if (!o.mat) await p.waitForFunction(() => /\d|hết|out/i.test(document.querySelector('#slotLeft').textContent)); return p; };
  const dong = async (p, l) => ok(await p.isVisible('#closedBox') && await p.isHidden('#buyer') && await p.isHidden('#tgrid') && await p.isHidden('#bar') && await p.isHidden('#chips'), l + ': không còn chỗ đặt trước');
  const chup = async (p, ten) => { if (!A) return; await p.screenshot({ path: A + '/' + ten + '-dau.png' }); await p.evaluate(() => document.querySelector('.slots').scrollIntoView()); await p.waitForTimeout(300); await p.screenshot({ path: A + '/' + ten + '-ve.png' }); };
  const the = async (cac, now) => {
    for (const [u, tag, cta, href] of cac) {
      const p = await m.page({ mobile: true, consent: 'no', now }); await p.goto_(u); const c = p.locator('.ev[data-slug=countdown2027]').first(); await c.scrollIntoViewIfNeeded(); await p.waitForTimeout(500);
      const co = [await c.locator('[data-role=tag]').textContent(), await c.locator('[data-role=cta]').textContent()]; ok.eq(co, [tag, cta], 'thẻ ở ' + u); ok(await c.locator('[data-role=tag]').isVisible() && await c.evaluate(e => { const t = e.querySelector('[data-role=tag]'), a = t.getBoundingClientRect(), b = t.parentNode.getBoundingClientRect(); return t.scrollWidth <= t.clientWidth && a.right <= b.right && a.bottom <= b.bottom; }), 'thẻ ở ' + u + ': điện thoại thấy nhãn, không tràn');
      ok(href.test(await c.locator('a.ev-cta').getAttribute('href')), 'thẻ ở ' + u + ': đúng link'); if (A) await c.screenshot({ path: A + '/the' + u.replace(/\//g, '_') + tag.replace(/\W+/g, '') + '.png' });
    }
  };

  for (const now of [undefined, SAU]) { // còn đang nhận đặt trước (23/12) và đã đóng đặt trước (trưa 31/12)
    const k = now ? 'đã đóng' : 'đang mở';
    if (!now) { // còn vé
      S(80, 20); const p = await mo(''), c = await chu(p); ok(c.st === 'open' && /Đặt trước 350k, tại cửa 450k.*80 chỗ đặt trước/.test(c.sub) && /350k/i.test(c.hero) && c.hoi === 8 && await p.isVisible('#buyer') && /Đặt trước chỉ 350k/.test(c.a3), 'còn vé: mời đặt', c);
    }
    // hết đặt trước, còn chỗ tại điểm
    S(2, 5);
    for (const [q, l] of [['', 'vi'], ['?lang=en', 'en']]) for (const mobile of [true, false]) {
      const p = await mo(q, { mobile, w: mobile ? 390 : 1280, now }), c = await chu(p), vi = l === 'vi', ten = k + ' ' + l;
      ok(c.st === 'door' && (vi ? /^Còn 5 chỗ tại điểm Vé đặt trước đã hết\. Vé tại điểm 450\.000đ/ : /^5 seats left at the door Seats to book ahead are sold out\. Door tickets are 450,000/).test(c.box), ten + ': khung báo', c);
      ok([c.hero, c.sub, c.slot, c.a3].every(x => (vi ? /5 chỗ/i : /5 seats|: 5[.,]/i).test(x)) && !/20/.test(c.hero + c.sub + c.slot + c.a3.replace('20:30', '')), ten + ': mọi chỗ cùng ghi 5', c);
      ok(c.hoi === 7, ten + ': cất câu hỏi về đặt trước', c.hoi); await dong(p, ten); ok(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth), ten + ': không tràn ngang');
      if (now) await chup(p, 'con-' + l + (mobile ? '-dt' : '-mt'));
    }
    await the([['/', 'Còn 5 chỗ tại điểm', 'Xem vé tại điểm', /countdown2027\/#ve$/], ['/en/', '5 seats at the door', 'See door tickets', /lang=en#ve$/], ['/houses/sincerely/', 'Còn 5 chỗ tại điểm', 'Xem vé tại điểm', /#ve$/]], now);
    // hết sạch
    S(2, 0);
    for (const [q, l] of [['', 'vi'], ['?lang=en', 'en']]) for (const mobile of [true, false]) {
      const p = await mo(q, { mobile, w: mobile ? 390 : 1280, now }), c = await chu(p), vi = l === 'vi', ten = k + ' ' + l + ' hết sạch';
      ok(c.st === 'full' && [c.top, c.hero, c.box, c.slot, c.a3].every(x => (vi ? /hết vé/i : /sold out/i).test(x)) && (vi ? /đã có chủ hết/ : /Every seat for this night is taken/).test(c.sub), ten, c);
      ok(!/còn \d|\d+ (chỗ|seats)|xem thông tin/i.test([c.top, c.hero, c.sub, c.box, c.slot, c.a3].join()), ten + ': không còn chữ mời mua', c); await dong(p, ten); ok(await p.isVisible('.tickets [data-tim-ve]'), ten + ': vẫn tìm lại vé được');
      if (now) await chup(p, 'het-' + l + (mobile ? '-dt' : '-mt'));
    }
    await the([['/', 'Hết vé', 'Báo mình khi có đêm mới', /quan-tam=countdown2027/], ['/events/', 'Hết vé', 'Báo mình khi có đêm mới', /quan-tam/], ['/houses/sincerely/', 'Hết vé', 'Báo mình khi có đêm mới', /quan-tam/], ['/en/', 'Sold out', 'Tell me about the next one', /^\/en\/events/], ['/en/events/', 'Sold out', 'Tell me about the next one', /quan-tam/]], now);
  }

  // đang mở trang mà có người mua nốt, rồi có người huỷ: trang tự đổi, không phải tải lại
  S(2, 1); let p = await mo('', { now: SAU }); ok((await chu(p)).st === 'door', 'còn 1 chỗ');
  p.on('dialog', d => d.dismiss()); const lai = async st => { await p.evaluate(() => dispatchEvent(new Event('online'))); await p.waitForFunction(s => document.body.dataset.ve === s, st); return chu(p); };
  S(2, 0); let c = await lai('full'); ok(/Đã hết vé/.test(c.box), 'có người mua nốt: báo hết', c); await p.click('[data-lang-btn]'); c = await chu(p); ok(/Sold out/.test(c.box) && /Every seat/.test(c.sub), 'đổi tiếng vẫn đúng tình trạng', c); await p.click('[data-lang-btn]');
  S(2, 3); c = await lai('door'); ok(/Còn 3 chỗ/.test(c.box) && /3 chỗ/.test(c.sub), 'có người huỷ: mở lại', c);
  p = await mo(''); S(6, 0); await p.evaluate(() => dispatchEvent(new Event('online'))); await p.waitForFunction(() => /^(open|low)$/.test(document.body.dataset.ve)); ok(await p.isVisible('#buyer'), 'còn hạn đặt trước mà có chỗ trả lại: mở đặt trước lại');

  // mất mạng: nói thật là chưa biết, không ghi số nào
  S(2, 5); m.S.fail = () => 'abort'; p = await mo('', { now: SAU, mat: true }); await p.waitForTimeout(600); c = await chu(p); m.S.fail = null;
  ok(c.st === 'closed' && /Chưa lấy được/.test(c.slot) && /nhắn cho Xóm/.test(c.box) && !/\d+ chỗ|hết vé/i.test([c.top, c.hero, c.sub, c.box, c.slot, c.a3].join()), 'mất mạng', c); await dong(p, 'mất mạng');

  // khách đang chờ xác nhận mở lại đơn, rồi quán xác nhận thì nhận vé
  S(2, 0); p = await m.page({ mobile: true, consent: 'no' }); await p.goto_(U + '?order=' + cho.orderId); await p.waitForSelector('#sheetIn[data-stage=pay]');
  await p.click('#paidBtn'); await p.waitForSelector('#sheetIn[data-stage=wait]'); G.confirm(cho.orderId); await p.evaluate(() => document.dispatchEvent(new Event('visibilitychange'))); await p.waitForSelector('.dv-ve li'); ok(await p.locator('.dv-ve li').count() === 2, 'khách cũ: báo chuyển khoản, nhận đủ 2 vé');
  p = await m.page({ mobile: true, consent: 'no' }); await p.goto_(U); await p.locator('.tickets [data-tim-ve]').click(); await p.waitForSelector('dialog[open] #tvEmail'); ok(true, 'tìm lại vé qua email vẫn mở');
  p = await m.page({ consent: 'no', now: '2027-01-01T03:00:00+07:00' }); await p.goto_(U); ok(/đã qua/.test(await p.textContent('#closedBox')), 'sau đêm diễn: báo đã qua');
  c = await chu(p); ok(c.st === 'past' && !c.a3 && !/còn \d|tại điểm|đặt trước/i.test([c.top, c.hero, c.sub, c.box, c.slot].join()), 'sau đêm diễn: không còn câu nào mời mua vé', c);
  ok.eq(m.S.errors, [], 'không có lỗi JavaScript');
});
