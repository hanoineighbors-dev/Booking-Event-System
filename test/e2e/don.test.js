/* Vòng đời đơn và tìm lại vé, cả Countdown lẫn Jazz.
   Chạy: jekyll build --config _config.yml,test/ngay.yml -d /tmp/hnb-site && node test/e2e/don.test.js */
const { run } = require('./may.js');
const DEM = { cd: { u: '/events/countdown2027/', n: 2, chon: p => p.evaluate(() => { const b = document.querySelector('.tk[data-k=ve] [data-d="1"]'); b.click(); b.click(); }) }, jz: { u: '/events/jazzbenxom2026/', n: 2, chon: p => p.click('#plus') } };
const dien = async (p, e) => { await p.fill('#bName', 'Khách Thử'); await p.fill('#bPhone', '0912 345 678'); await p.fill('#bEmail', e); };
const dat = async (p, d, e = 'thu@example.com') => { await p.waitForFunction(() => /\d/.test((document.querySelector('#slotLeft') || document.querySelector('#left')).textContent)); await d.chon(p); await dien(p, e); await p.click('#submitBtn'); await p.waitForSelector('#sheetIn[data-stage=pay]'); };
const st = (p, s) => p.waitForSelector('#sheetIn[data-stage=' + s + ']');
const xem = p => p.evaluate(() => document.dispatchEvent(new Event('visibilitychange')));

for (const k of ['cd', 'jz']) run('Đơn vé ' + k, async (ok, start) => {
  const m = await start(), S = m.S, G = S.gas[k], d = DEM[k]; let p = await m.page({ mobile: true, consent: 'no' }); await p.goto_(d.u); await dat(p, d);
  const id = G.orders()[0][0], chu = await p.innerText('#sheetIn');
  // 1. chờ thanh toán
  ok(chu.includes(id) && /Nhà đang giữ chỗ cho bạn/.test(chu) && /thu@example\.com/.test(chu) && /\d\d:\d\d:\d\d/.test(await p.textContent('#hold')), 'chờ thanh toán: mã đơn, giờ giữ, nơi nhận vé'); ok(await p.locator('.copy').count() === 3, 'chép được số tài khoản, số tiền, nội dung');
  await p.click('.copy >> nth=2'); ok.eq(await p.evaluate(() => navigator.clipboard.readText()), id.replace('-', ''), 'chép đúng nội dung chuyển khoản');
  ok(await p.evaluate(() => [...document.querySelectorAll('#sheetIn canvas')].length) === 0, 'chưa có vé QR khi chưa xác nhận'); ok.eq(G.get({ action: 'status', orderId: id }).tickets, undefined, 'backend không đưa vé khi chưa xác nhận');
  // 2. chờ xác nhận, bấm hai lần, mạng lỗi
  S.fail = (x, b) => b.action === 'paid' ? 'abort' : null; await p.click('#paidBtn'); await p.waitForFunction(() => document.querySelector('#sheetErr').textContent); ok(await p.isEnabled('#paidBtn'), 'báo chuyển khoản khi mạng lỗi: bấm lại được'); S.fail = null;
  await p.evaluate(() => { const b = document.querySelector('#paidBtn'); b.click(); b.click(); }); await st(p, 'wait'); const w = await p.innerText('#sheetIn'); ok(/Nhà đang kiểm tra giao dịch của bạn/.test(w) && !/đã nhận được/.test(w) && w.includes(id), 'chờ xác nhận: không nói đã nhận tiền', w);
  await p.click('[data-copy-link]'); const link = await p.evaluate(() => navigator.clipboard.readText()); ok(link.endsWith(d.u + '?order=' + id), 'link đơn', link);
  // 3. xác nhận
  G.confirm(id); await xem(p); await p.waitForSelector('.dv-ve canvas'); await p.waitForFunction(() => document.querySelector('.dv-ve canvas').width > 200);
  const v = await p.innerText('#sheetIn'); ok(await p.locator('.dv-ve li').count() === d.n && /Chỉ đường/.test(v) && /Lưu vào lịch/.test(v) && /131/.test(v), 'đã xác nhận: đủ vé, địa chỉ, lịch', v); ok.eq(G.mails.filter(x => x.to === 'thu@example.com').length, 1, 'một email vé cho khách');
  const ics = await p.evaluate(async () => { const r = await fetch(document.querySelector('.dv-ev a[download]').href); return [r.status, (await r.text()).slice(0, 15)]; }); ok.eq(ics, [200, 'BEGIN:VCALENDAR'], 'tải được file lịch');
  const ve = await p.getAttribute('.dv-ve a', 'href'), q = await m.page({ mobile: true }); await q.goto(ve + '&lang=en'); await q.waitForTimeout(600); ok(/TICKET|ticket|QR/i.test(await q.innerText('body')) && await q.evaluate(() => document.documentElement.lang) === 'en', 'trang vé tiếng Anh');
  // tải lại: vẫn là vé, không tạo đơn
  await p.reload(); await p.waitForSelector('#resume:not([hidden])'); ok(/đã có vé/.test(await p.textContent('#resumeId')) && G.orders().length === 1, 'tải lại: thanh nhắc "đã có vé"');
  // 4. hết giờ giữ chỗ
  await p.click('#resumeBtn'); await st(p, 'done'); await p.click('[data-new]'); await dat(p, d, 'het@example.com'); const id2 = G.orders().map(r => r[0]).find(x => x !== id); G.expire(id2); (G.g.expireOrders || G.g.hetHan || G.g.sweep || (() => { }))();
  p = await m.page({ mobile: true, consent: 'no' }); await p.goto_(d.u + '?order=' + id2.toLowerCase()); await st(p, 'cancel').catch(() => { }); const h = await p.innerText('#sheetIn'); ok(/hết giờ giữ chỗ/i.test(h) && /Đừng chuyển thêm lần nữa/.test(h) && /m\.me/.test(await p.innerHTML('#sheetIn')), 'hết giờ: dặn khách đã trả tiền đừng trả lại', h);
  // mã sai
  p = await m.page({ mobile: true, consent: 'no' }); await p.goto_(d.u + '?order=XX-000000'); await st(p, 'lost'); ok(/Chưa tìm thấy đơn này/i.test(await p.innerText('#sheetIn')), 'mã sai');
  await p.click('#sheetIn [data-tim-ve]'); await p.waitForSelector('#tvEmail');
  // tìm lại vé
  await p.fill('#tvEmail', 'sai'); await p.click('.tv [type=submit]'); ok(await p.textContent('#tvErr') !== '', 'email sai: có báo');
  const n0 = G.mails.length; await p.fill('#tvEmail', 'la@example.com'); await p.click('.tv [type=submit]'); await p.waitForSelector('.tv [data-lai]'); const la = (await p.innerText('.tv')).replace('la@example.com', '@'); ok.eq(G.mails.length, n0, 'email không có đơn: không gửi thư');
  await p.click('.tv [data-lai]'); await p.waitForSelector('#tvEmail'); await p.fill('#tvEmail', 'thu@example.com'); await p.click('.tv [type=submit]'); await p.waitForSelector('.tv [data-lai]'); ok.eq((await p.innerText('.tv')).replace('thu@example.com', '@'), la, 'câu trả lời giống hệt nhau, không lộ ai đã đặt'); ok(!(await p.innerText('.tv')).includes(id), 'không hiện đơn khi chưa mở link');
  const thu = G.mails[G.mails.length - 1], url = (JSON.stringify(thu).match(/\?xem=([0-9a-f]{32})/) || [])[1]; ok(thu.to === 'thu@example.com' && url, 'link gửi về đúng email');
  p = await m.page({ mobile: true, consent: 'yes' }); await p.goto_(d.u + '?xem=' + url); await p.waitForSelector('#sheetIn[data-stage=done]'); ok(!/xem=/.test(p.url()) && await p.locator('.dv-ve li').count() === d.n, 'mở link: thấy vé, mã không nằm lại trên địa chỉ');
  ok(!JSON.stringify([S.hits, await p.evaluate(() => window.dataLayer || [])]).includes(url), 'mã trong link không lọt vào đo lường');
  p = await m.page({ mobile: true, consent: 'no' }); await p.goto_(d.u + '?xem=' + 'a'.repeat(32)); await p.waitForSelector('#tvEmail'); ok(/hết hạn/.test(await p.innerText('.tv')), 'link sai hoặc hết hạn');
  // hai đơn cùng email
  p = await m.page({ mobile: true, consent: 'no' }); await p.goto_(d.u); await dat(p, d, 'thu@example.com'); p = await m.page({ mobile: true, consent: 'no' }); await p.goto_(d.u + '?xem=' + url + '&lang=en'); await p.waitForSelector('.tv-list'); ok(await p.locator('.tv-list li').count() === 2 && /Your bookings?|booking/i.test(await p.innerText('.tv')), 'nhiều đơn thì cho chọn');
  await p.click('.tv-list li:has-text("transfer") button').catch(() => { }); await st(p, 'pay').catch(() => { }); ok(await p.isVisible('#paidBtn'), 'đơn chưa trả, còn giờ: thanh toán tiếp', await p.innerText('body').then(x => x.slice(0, 200)));
  await p.keyboard.press('Escape'); ok(await p.isHidden('#sheet'), 'Esc đóng tờ đơn');
  ok.eq(S.errors, [], 'không có lỗi console'); ok.eq([...new Set(S.missing)], [], 'không thiếu file');
});

run('Jazz: form và chỗ', async (ok, start) => {
  const m = await start(), S = m.S, G = S.gas.jz; let p = await m.page({ mobile: true, consent: 'no' }); await p.goto_(DEM.jz.u); await p.waitForFunction(() => /\d/.test(document.querySelector('#left').textContent));
  ok(await p.evaluate(() => { const a = document.querySelector('.tuoi').getBoundingClientRect(), b = document.querySelector('#buyer').getBoundingClientRect(); return a.top < b.top; }), 'điều kiện 18+ nằm trước form');
  await p.click('#plus'); await p.click('#plus'); await p.click('#wPlus'); await p.fill('#bName', 'Khách Thử'); await p.click('[data-lang-btn]'); ok.eq([await p.textContent('#qty'), await p.textContent('#wine'), await p.inputValue('#bName'), await p.textContent('#total')], ['3', '1', 'Khách Thử', '450,000 VND'], 'đổi tiếng giữ số chỗ, rượu, tên');
  ok(/tasting/i.test(await p.innerText('#sumSeat')) && /full/i.test(await p.innerText('#sumWine')), 'phân biệt ly nếm thử và ly đầy', [await p.innerText('#sumSeat'), await p.innerText('#sumWine')]);
  await dien(p, 'j@example.com'); S.delay = 200; await p.evaluate(() => { const b = document.querySelector('#submitBtn'); b.click(); b.click(); }); await st(p, 'pay'); S.delay = 0; ok(G.orders().length === 1 && G.orders()[0].includes(450000), 'một đơn 450.000đ', G.orders()[0].map(String));
  let lan = 0; p = await m.page({ mobile: true, consent: 'no' }); await p.goto_(DEM.jz.u); await p.waitForTimeout(200); await dien(p, 'r@example.com'); S.fail = (k, b) => b.action === 'create' && !lan++ ? 'after' : null; await p.click('#submitBtn'); await p.waitForFunction(() => document.querySelector('#formErr').textContent); await p.click('#submitBtn'); await st(p, 'pay'); S.fail = null; ok.eq(G.orders().filter(r => r.includes('r@example.com')).length, 1, 'mạng rớt rồi bấm lại: một đơn');
  // backend cũ
  const o = await start({ cu: true }); p = await o.page({ mobile: true, consent: 'no' }); await p.goto_(DEM.jz.u); await dat(p, DEM.jz); await p.click('#paidBtn'); await st(p, 'wait'); o.S.gas.jz.confirm(o.S.gas.jz.orders()[0][0]); await xem(p); await p.waitForSelector('.dv-ve li'); ok(await p.locator('.dv-ve li').count() === 2, 'backend cũ: vẫn đặt và nhận vé');
  ok.eq([...S.errors, ...o.S.errors], [], 'không có lỗi console');
});
