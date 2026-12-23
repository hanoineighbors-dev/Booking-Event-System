// Task 01 + 02: nút trang chủ, link theo từng nhà, đổi tiếng giữ đúng chỗ đang xem.
const { run, O } = require('./may');
run('Trang chủ và đổi tiếng', async (ok, start) => {
  const M = await start(); const rel = p => p.url().replace(O, '');
  const house = p => p.evaluate(() => document.querySelector('.tab[aria-selected=true]').dataset.h);
  const lang = p => p.locator('.site-header [data-doi-tieng]');

  for (const [w, mobile] of [[390, true], [1440, false]]) {
    const p = await M.page({ w, mobile }), t = w + 'px: ';
    for (const [l, chu, dau] of [['vi', 'Khám phá ba căn nhà', ''], ['en', 'Explore our houses', '/en']]) {
      await p.goto_(dau + '/');
      const b = p.locator('.hero .btn.gold');
      ok.eq(await b.innerText(), chu, t + 'chữ nút ' + l);
      ok(!/Tìm nhà gần bạn|near you/.test(await p.content()), t + l + ' không còn chữ cũ');
      await b.click(); await p.waitForTimeout(500);
      const y = await p.evaluate(() => document.getElementById('h-nha').getBoundingClientRect().top);
      ok(y >= 0 && y < 200, t + l + ' cuộn tới tiêu đề Ba căn nhà, không bị che', y);
    }
    // từng nhà: menu, chỉ đường, gọi
    for (const dau of ['', '/en']) {
      await p.goto_(dau + '/');
      const r = await p.evaluate(() => [...document.querySelectorAll('article.house')].map(h => [h.querySelector('h3').textContent, h.querySelector('.btn.line').getAttribute('href'), h.querySelector('.tel').getAttribute('href'), h.querySelector('.btn.dark').href]));
      ok.eq(r.map(x => x[1]), ['tt', 'nt', 'hc'].map(h => dau + '/menu/#' + h), t + dau + ' Xem menu đúng nhà');
      ok(r.every(x => /^tel:\+?\d{9,}/.test(x[2]) && /google|goo\.gl/.test(x[3])), t + dau + ' gọi và chỉ đường', r);
      ok(new Set(r.map(x => x[2])).size === 3 && new Set(r.map(x => x[3])).size === 3, t + dau + ' ba nhà ba số, ba bản đồ');
      for (const i of [0, 1, 2]) { await p.goto_(dau + '/'); await p.locator('article.house .btn.line').nth(i).click(); await p.waitForLoadState(); ok.eq(await house(p), ['tt', 'nt', 'hc'][i], t + dau + ' bấm Xem menu mở nhà thứ ' + (i + 1)); }
    }

    // đổi tiếng ở menu
    for (const h of ['tt', 'nt', 'hc']) {
      await p.goto_('/menu/#' + h); ok.eq(await house(p), h, t + 'mở /menu/#' + h);
      await lang(p).click(); await p.waitForURL('**/en/menu/**'); ok.eq([rel(p), await house(p)], ['/en/menu/#' + h, h], t + 'VI sang EN giữ ' + h);
      await lang(p).click(); await p.waitForURL(u => !u.pathname.startsWith('/en')); ok.eq([rel(p), await house(p)], ['/menu/#' + h, h], t + 'EN về VI giữ ' + h);
      await p.reload(); ok.eq(await house(p), h, t + 'tải lại vẫn ở ' + h);
    }
    // chọn nhà bằng tab rồi đổi tiếng, Back/Forward
    await p.goto_('/menu/?utm_source=kiemtra'); await p.click('.tab[data-h=hc]'); await p.click('.tab[data-h=nt]');
    ok.eq(rel(p), '/menu/?utm_source=kiemtra#nt', t + 'địa chỉ đi theo nhà đang chọn');
    await p.goBack(); ok.eq(await house(p), 'hc', t + 'Back về nhà trước');
    await p.goBack(); ok.eq(await house(p), 'tt', t + 'Back lần nữa về nhà đầu');
    await p.goForward(); ok.eq(await house(p), 'hc', t + 'Forward');
    await lang(p).click(); await p.waitForURL('**/en/menu/**'); ok.eq(rel(p), '/en/menu/?utm_source=kiemtra#hc', t + 'giữ ?utm và nhà');
    await p.goBack(); await p.waitForURL(u => !u.pathname.startsWith('/en')); ok.eq([rel(p), await house(p)], ['/menu/?utm_source=kiemtra#hc', 'hc'], t + 'Back sau khi đổi tiếng');
    // nhóm món
    await p.goto_('/en/menu/#hc'); await p.locator('.chips:not([hidden]) a').nth(3).click(); await p.waitForTimeout(700);
    const id = await p.evaluate(() => document.querySelector('.chips:not([hidden]) a[aria-current]').hash);
    await lang(p).evaluate(a => a.click()); await p.waitForURL(u => !u.pathname.startsWith('/en')); await p.waitForTimeout(300);
    ok.eq([rel(p), await house(p)], ['/menu/' + id, 'hc'], t + 'đang đọc nhóm món thì sang bản kia đúng nhóm');
    const top = await p.evaluate(i => document.querySelector(i).getBoundingClientRect().top, id);
    ok(top > -5 && top < 220, t + 'nhóm món nằm trong màn hình', top);
    await p.context().close();
  }

  const p = await M.page({ w: 1440, h: 900 });
  await p.goto_('/menu/#hc'); ok.eq(await p.evaluate(() => document.documentElement.dataset.xem), 'to-gap', 'máy tính vẫn mở tờ gấp');
  await p.click('.swap-top'); await p.reload(); ok.eq(await p.evaluate(() => document.documentElement.dataset.xem), 'danh-sach', 'tự chọn danh sách thì giữ danh sách');
  await p.evaluate(() => sessionStorage.removeItem('hnb_xem')); await p.goto_('/'); await p.goto_('/menu/#nt-do-an');
  ok.eq(await p.evaluate(() => document.querySelector('.house.on').dataset.pick), 'food', '#nt-do-an vẫn mở quyển đồ ăn');
  await lang(p).click(); await p.waitForURL('**/en/menu/**'); ok.eq(await house(p), 'nt', 'từ quyển đồ ăn sang EN vẫn ở Big Hug');

  // giữ chữ đang gõ
  await p.goto_('/events/'); await p.fill('#bm0t', 'Khách thử'); await p.fill('#bm0l', 'thu@example.com');
  await lang(p).click(); await p.waitForURL('**/en/events/'); await p.waitForTimeout(100);
  ok.eq([await p.inputValue('#bm0t'), await p.inputValue('#bm0l')], ['Khách thử', 'thu@example.com'], 'ô Báo mình giữ chữ khi đổi tiếng');
  await p.goto_('/thu/?nha=big-hug'); await p.check('[data-nha=sincerely]', { force: true }); await p.fill('#thuNoiDung', 'Một lá thư\nhai dòng'); await p.fill('#thuTen', 'Hàng xóm');
  await lang(p).click(); await p.waitForURL('**/en/letter/**'); await p.waitForTimeout(100);
  ok.eq([await p.inputValue('#thuNoiDung'), await p.inputValue('#thuTen'), await p.isChecked('[data-nha=sincerely]')], ['Một lá thư\nhai dòng', 'Hàng xóm', true], 'lá thư giữ nội dung và con tem');
  await p.goto_('/en/letter/'); ok.eq(await p.inputValue('#thuNoiDung'), '', 'mở lại lần sau thì thư trống, không giữ dữ liệu cũ');

  // mọi trang chính: đổi tiếng không 404, đi và về đúng trang
  for (const u of ['/', '/menu/', '/events/', '/thu/']) {
    await p.goto_(u + '?utm_medium=x'); await lang(p).click(); await p.waitForURL('**/en/**'); const e = rel(p);
    await lang(p).click(); await p.waitForURL(x => !x.pathname.startsWith('/en')); ok(rel(p).startsWith(u + '?utm_medium=x'), 'đi và về ' + u, [e, rel(p)]);
  }
  await p.goto_('/tuyendung/'); ok.eq(await lang(p).evaluate(a => { a.dispatchEvent(new Event('focusin', { bubbles: true })); return [a.getAttribute('href'), a.target]; }), ['/en/', ''], 'Tuyển dụng chưa có bản Anh: về trang chủ tiếng Anh');
  await p.goto_('/#ba-can-nha'); await lang(p).evaluate(a => a.click()); await p.waitForURL('**/en/**'); ok.eq(rel(p), '/en/#ba-can-nha', 'trang chủ giữ #ba-can-nha');
  // chân trang (điện thoại hẹp dùng nút này)
  await p.goto_('/menu/#hc'); await p.locator('.site-footer [data-doi-tieng]').click(); await p.waitForURL('**/en/menu/**'); ok.eq(rel(p), '/en/menu/#hc', 'nút đổi tiếng ở chân trang');
  ok.eq(M.S.missing, [], 'không có link hỏng'); ok.eq(M.S.errors, [], 'không có lỗi console');
});
