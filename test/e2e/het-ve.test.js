/* Countdown báo hết vé đặt trước (hetVe, het_ve): không đặt mới được, khách đã đặt vẫn xem, tìm lại và nhận vé.
   Chạy: jekyll build --config _config.yml,test/ngay.yml -d /tmp/hnb-site && node test/e2e/het-ve.test.js */
const { run } = require('./may.js');
const U = '/events/countdown2027/', A = process.env.ANH;
run('Countdown: hết vé', async (ok, start) => {
  const m = await start({ hetVe: true }), G = m.S.gas.cd, buyer = { name: 'Khách Cũ', phone: '0912345678', email: 'cu@example.com', note: '' };
  const cho = G.call({ action: 'create', buyer, items: { ve: 2 }, key: 'k'.repeat(32) }); // Sheet giả còn 78 chỗ: trang vẫn phải báo hết
  for (const [q, l] of [['', 'vi'], ['?lang=en', 'en']]) for (const mobile of [true, false]) {
    const p = await m.page({ mobile, w: mobile ? 390 : 1280, consent: 'no' }); await p.goto_(U + q);
    const xem = async khi => {
      const b = await p.textContent('#closedBox');
      ok((l === 'vi' ? /Đã hết vé, còn 20 chỗ tại điểm.*450\.000/ : /Sold out online, 20 seats left at the door.*450,000/).test(b), l + ' ' + khi + ': khung báo', b);
      ok(await p.isVisible('#closedBox') && await p.isHidden('#buyer') && await p.isHidden('#tgrid') && await p.isHidden('#bar') && await p.isHidden('#chips'), l + ' ' + khi + ': không còn chỗ đặt vé');
      ok(/20/.test(await p.textContent('#heroCta')), l + ' ' + khi + ': nút đầu trang', await p.textContent('#heroCta'));
    };
    await xem('chưa có số'); await p.waitForFunction(() => /\d/.test(document.querySelector('#slotLeft').textContent)); await xem('có số thật');
    ok(await p.locator('details:visible').count() === 7, 'cất câu hỏi về đặt trước', await p.locator('details:visible').count());
    ok(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth), 'không tràn ngang');
    if (A) { await p.screenshot({ path: A + '/' + l + (mobile ? '-dt' : '-mt') + '-dau.png' }); await p.evaluate(() => document.querySelector('.slots').scrollIntoView()); await p.waitForTimeout(300); await p.screenshot({ path: A + '/' + l + (mobile ? '-dt' : '-mt') + '-ve.png' }); }
  }
  // khách đang chờ xác nhận mở lại đơn, rồi quán xác nhận thì nhận vé
  let p = await m.page({ mobile: true, consent: 'no' }); await p.goto_(U + '?order=' + cho.orderId); await p.waitForSelector('#sheetIn[data-stage=pay]');
  await p.click('#paidBtn'); await p.waitForSelector('#sheetIn[data-stage=wait]'); G.confirm(cho.orderId); await p.evaluate(() => document.dispatchEvent(new Event('visibilitychange'))); await p.waitForSelector('.dv-ve li'); ok(await p.locator('.dv-ve li').count() === 2, 'khách cũ: báo chuyển khoản, nhận đủ 2 vé');
  p = await m.page({ mobile: true, consent: 'no' }); await p.goto_(U); await p.locator('.tickets [data-tim-ve]').click(); await p.waitForSelector('dialog[open] #tvEmail'); ok(true, 'tìm lại vé qua email vẫn mở');
  // các trang liệt kê sự kiện
  for (const [u, tag, cta] of [['/', 'Hết vé · còn 20 chỗ tại điểm', 'Còn 20 chỗ tại điểm'], ['/events/', 'Hết vé · còn 20 chỗ tại điểm', 'Còn 20 chỗ tại điểm'], ['/houses/sincerely/', 'Hết vé · còn 20 chỗ tại điểm', 'Còn 20 chỗ tại điểm'], ['/en/', 'Sold out · 20 seats at the door', '20 seats at the door'], ['/en/events/', 'Sold out · 20 seats at the door', '20 seats at the door']]) {
    p = await m.page({ mobile: true, consent: 'no' }); await p.goto_(u); const c = p.locator('.ev[data-slug=countdown2027]').first(); await c.scrollIntoViewIfNeeded(); await p.waitForTimeout(500);
    ok.eq([await c.locator('[data-role=tag]').textContent(), await c.locator('[data-role=cta]').textContent(), /#ve$/.test(await c.locator('a.ev-cta').getAttribute('href'))], [tag, cta, true], 'thẻ ở ' + u);
    ok(!/350k|Đặt trước 3|Book ahead/.test(await c.textContent()), 'thẻ ở ' + u + ' không mời đặt trước'); if (A) await c.screenshot({ path: A + '/the' + u.replace(/\//g, '_') + '.png' });
  }
  p = await m.page({ consent: 'no', now: '2027-01-01T03:00:00+07:00' }); await p.goto_(U); ok(/đã qua/.test(await p.textContent('#closedBox')), 'sau đêm diễn: báo đã qua');
  ok.eq(m.S.errors, [], 'không có lỗi JavaScript');
});
