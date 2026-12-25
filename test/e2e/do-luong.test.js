/* Đo lường (Task 09): đúng sự kiện, đúng tham số, không có thông tin khách, tôn trọng lựa chọn cookie.
   Chạy: jekyll build --config _config.yml,test/ngay.yml -d /tmp/hnb-site && node test/e2e/do-luong.test.js */
const { run } = require('./may.js');
run('Đo lường', async (ok, start) => {
  const m = await start(), S = m.S, G = S.gas.cd;
  // dataLayer mất khi chuyển trang nên ghi lại từng lệnh ra ngoài
  const ghi = [], mo = async (url, o = {}) => { const p = await m.page({ mobile: true, consent: 'yes', ...o }); await p.exposeFunction('__ghi', x => ghi.push(x)); await p.addInitScript(() => { let v = [], push = v.push; v.push = function (a) { try { window.__ghi(JSON.parse(JSON.stringify([...a]))); } catch (e) { } return push.apply(v, arguments); }; Object.defineProperty(window, 'dataLayer', { get: () => v, set: () => { } }); }); await p.goto_(url); return p; };
  const cua = n => ghi.filter(x => x[0] === 'event' && x[1] === n).map(x => x[2]);
  const nhin = p => p.evaluate(async () => { for (let y = 0; y < document.body.scrollHeight; y += 250) { scrollTo(0, y); await new Promise(r => setTimeout(r, 40)); } });
  const ngung = p => p.evaluate(() => document.addEventListener('click', e => { const a = e.target.closest('a'); if (a && !/^#/.test(a.getAttribute('href'))) e.preventDefault(); }, false));

  let p = await mo('/'); await nhin(p); await p.waitForTimeout(200); ok.eq(cua('view_house').map(x => x.house_id).sort().length, 3, 'trang chủ: view_house đủ ba nhà'); ok(cua('view_house').every(x => x.house_id && x.language === 'vi' && x.source_page === '/'), 'tham số view_house', cua('view_house'));
  await ngung(p); const nha = p.locator('.house[data-nha]').first(); await nha.locator('a[href*="maps"]').first().click(); await nha.locator('a[href^="tel:"]').first().click(); ok(cua('click_directions')[0]?.house_id && cua('click_call')[0]?.house_id, 'chỉ đường, gọi điện kèm mã nhà'); await p.locator('a[href*="m.me"]').first().click(); ok(cua('click_message').length === 1, 'nhắn tin');
  p = await mo('/menu/'); await p.waitForTimeout(200); ok.eq(cua('view_menu').length, 1, 'view_menu một lần khi mở'); await p.click('.tab >> nth=1'); ok(cua('change_house').length === 1 && cua('change_house')[0].house_id !== cua('view_menu')[0].house_id, 'change_house', [cua('change_house'), cua('view_menu')]);
  await p.click('[data-doi-tieng] >> visible=true'); await p.waitForURL('**/en/menu/**'); ok.eq(cua('switch_language').length, 1, 'switch_language');

  p = await mo('/events/'); await p.locator('.ev[data-slug=dragbrunch]').scrollIntoViewIfNeeded(); await p.waitForSelector('.ev[data-slug=dragbrunch][data-state=none]'); await p.click('.ev[data-slug=dragbrunch] .ev-cta'); await p.fill('#bm0t', 'Nguyễn Kín'); await p.fill('#bm0l', '0987 000 111'); await p.click('#bao-minh button[type=submit]'); await p.waitForSelector('#bao-minh .bm-done:not([hidden])'); ok.eq(cua('event_notification_signup').map(x => x.event_id), ['dragbrunch'], 'event_notification_signup đúng sự kiện');

  // một đơn trọn vẹn
  p = await mo('/events/countdown2027/'); await p.waitForFunction(() => /\d/.test(document.querySelector('#slotLeft').textContent)); ok.eq(cua('view_event').pop().event_id, 'countdown2027', 'view_event');
  await p.evaluate(() => { for (let i = 0; i < 4; i++) document.querySelector('.tk[data-k=ve] [data-d="1"]').click(); }); ok(cua('select_ticket').length === 4 && cua('select_ticket')[3].ticket_quantity === 4 && cua('select_ticket')[3].order_value === 1400000 && cua('select_ticket')[3].currency === 'VND', 'select_ticket', cua('select_ticket')[3]);
  await p.click('[data-offer="0"]'); ok.eq(cua('accept_group_offer').map(x => [x.ticket_type, x.order_value]), [['nhom4', 1050000]], 'accept_group_offer');
  await p.fill('#bName', 'Nguyễn Kín'); await p.fill('#bPhone', '0987 000 111'); await p.fill('#bEmail', 'kin@example.com'); await p.fill('#bNote', 'Ghi chú riêng'); ok.eq(cua('begin_checkout').length, 1, 'begin_checkout một lần');
  await p.click('#submitBtn'); await p.waitForSelector('#sheetIn[data-stage=pay]'); ok.eq([cua('booking_created').length, cua('payment_confirmed').length], [1, 0], 'giữ chỗ xong: chỉ booking_created, chưa có payment_confirmed');
  const id = G.orders()[0][0]; await p.click('#paidBtn'); await p.waitForSelector('#sheetIn[data-stage=wait]'); ok.eq(cua('payment_confirmed').length, 0, 'khách tự báo chuyển khoản: chưa tính là đã trả');
  G.confirm(id); await p.evaluate(() => document.dispatchEvent(new Event('visibilitychange'))); await p.waitForSelector('.dv-ve li'); ok.eq(cua('payment_confirmed').map(x => [x.event_id, x.order_value, x.ticket_type]), [['countdown2027', 1050000, 'nhom4']], 'Nhà xác nhận: payment_confirmed');
  await p.reload(); await p.waitForSelector('#resume:not([hidden])'); await p.waitForTimeout(300); await p.click('#resumeBtn'); await p.waitForTimeout(300); ok.eq(cua('payment_confirmed').length, 1, 'tải lại trang: không đếm lần hai');
  await p.click('.x'); await p.locator('[data-tim-ve]').first().click(); await p.click('.tv [data-mo]'); ok.eq(cua('ticket_retrieved').length, 1, 'ticket_retrieved');

  // không có thông tin khách ở bất kỳ đâu gửi đi (trừ form Báo mình là khách tự gửi cho quán)
  const tok = G.sheet('Vé').d[1][6], ra = JSON.stringify([ghi, S.hits.filter(h => !/docs\.google\.com|vietqr/.test(h.url))]);
  for (const x of ['Kín', '0987', 'kin@', 'riêng', id, id.replace('-', ''), tok]) ok(!ra.includes(x), 'không gửi "' + (x === tok ? 'mã vé' : x) + '" cho công cụ đo lường');
  const cho = ['house_id', 'event_id', 'language', 'ticket_type', 'ticket_quantity', 'order_value', 'currency', 'source_page'];
  ok(['view_house', 'select_ticket', 'booking_created', 'payment_confirmed', 'ticket_retrieved'].every(n => cua(n).every(x => Object.keys(x).every(k => cho.includes(k)))), 'chỉ có tham số trong danh sách');
  await p.evaluate(() => { window.hnbDo('la_hoac', { event_id: 'x' }); window.hnbDo('view_event', { event_id: 'Nguyễn Văn A', email: 'a@b.co' }); }); ok(!cua('la_hoac').length && !JSON.stringify(cua('view_event')).includes('@'), 'sự kiện hoặc tham số lạ bị bỏ');

  // không đồng ý, hoặc chưa trả lời
  let n = ghi.length, h = S.hits.length; p = await mo('/events/countdown2027/', { consent: 'no' }); await nhin(p); ok(ghi.length === n && S.hits.slice(h).every(x => !/google-?analytics|googletagmanager|facebook/.test(x.url)), 'khách chọn Không: không tải, không gửi gì');
  n = ghi.length; h = S.hits.length; p = await mo('/events/countdown2027/', { consent: undefined }); await p.waitForSelector('#doLuong', { timeout: 6000 }); ok(ghi.length === n && S.hits.slice(h).every(x => !/googletagmanager|facebook/.test(x.url)), 'chưa trả lời: chưa gửi gì'); await p.click('#doLuong [data-v=yes]'); ok(ghi.slice(n).filter(x => x[1] === 'view_event').length === 1, 'đồng ý rồi mới gửi view_event');
  ok.eq(S.errors, [], 'không có lỗi console');
});
