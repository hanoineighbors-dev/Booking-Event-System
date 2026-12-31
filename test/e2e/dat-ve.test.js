/* Đặt vé Countdown: chọn vé, gợi ý vé nhóm, hai thứ tiếng, chống đơn trùng, hết chỗ, mạng lỗi, bản backend cũ.
   Chạy: jekyll build --config _config.yml,test/ngay.yml -d /tmp/hnb-site && node test/e2e/dat-ve.test.js */
const { run } = require('./may.js');
const U = '/events/countdown2027/', MO = '2026-12-23T10:00:00+07:00';
const khach = async (p, e = 'thu@example.com', sdt = '0912 345 678') => { await p.fill('#bName', 'Khách Thử'); await p.fill('#bPhone', sdt); await p.fill('#bEmail', e); };
const mo = async (m, o = {}, q = '') => { const p = await m.page({ mobile: true, consent: 'no', now: MO, ...o }); await p.goto_(U + q); await p.waitForFunction(() => !/^\s*$/.test(document.querySelector('#slotLeft').textContent)); return p; };
const bam = (p, k, n) => p.evaluate(([k, n]) => { for (let i = 0; i < Math.abs(n); i++) document.querySelector('.tk[data-k=' + k + '] [data-d="' + (n > 0 ? 1 : -1) + '"]').click(); }, [k, n]);
const chon = p => p.evaluate(() => Object.fromEntries([...document.querySelectorAll('.tk')].map(t => [t.dataset.k, +t.querySelector('output').textContent])));
const tong = p => p.textContent('#sumTot');
const goiY = p => p.evaluate(() => document.querySelector('#offer').hidden ? '' : document.querySelector('#offer').innerText.replace(/\s+/g, ' ').trim());

run('Countdown: gợi ý vé nhóm', async (ok, start) => {
  const m = await start(); let p = await mo(m);
  ok.eq(await tong(p), '0đ', 'chưa chọn thì tổng 0đ');
  // bấm từng người một: 1 tới 8 vé lẻ, sau mỗi lần gợi ý và tổng phải khớp
  const can = { 1: ['350.000đ', /./], 3: ['1.050.000đ', /Nhóm 4/], 4: ['1.400.000đ', /350\.000đ/], 5: ['1.750.000đ', /350\.000đ/], 6: ['2.100.000đ', /Nhóm 6.*(Nachos|nachos)/], 7: ['2.450.000đ', /tiết kiệm/i], 8: ['2.800.000đ', /tiết kiệm.*700\.000đ/i] };
  for (let i = 1; i <= 8; i++) { await bam(p, 've', 1); if (!can[i]) continue; const g = await goiY(p); ok(await tong(p) === can[i][0] && can[i][1].test(g), i + ' vé lẻ', [await tong(p), g]); }
  ok(await p.isDisabled('.tk[data-k=ve] [data-d="1"]'), 'vé lẻ dừng ở 8');
  // lên xuống nhiều lần: số, tổng không lệch
  await bam(p, 've', -8); await bam(p, 'nhom4', 2); await bam(p, 'nhom4', -1); await bam(p, 've', 3); await bam(p, 've', -2); await bam(p, 'nhom6', 1); await bam(p, 'nhom6', -1);
  ok.eq([await chon(p), await tong(p)], [{ ve: 1, nhom4: 1, nhom6: 0 }, '1.400.000đ'], 'lên xuống nhiều lần');
  await bam(p, 'nhom4', -1); await bam(p, 've', 4);
  // đổi một chạm, giữ thông tin đã nhập
  await khach(p); await p.fill('#bNote', 'Ngồi gần cửa sổ'); await p.click('[data-offer="0"]');
  ok.eq([await chon(p), await tong(p)], [{ ve: 1, nhom4: 1, nhom6: 0 }, '1.400.000đ'], 'đổi sang Nhóm 4 + 1 vé lẻ');
  ok(await p.inputValue('#bNote') === 'Ngồi gần cửa sổ' && await p.inputValue('#bName') === 'Khách Thử', 'đổi vé không mất thông tin đã nhập');
  ok(/Đã đổi|đổi sang|Xong/i.test(await goiY(p)), 'báo đã đổi', await goiY(p));
  // tổng đơn nói rõ số người, vé Nhà mời, Nachos
  await bam(p, 'nhom4', -1); await bam(p, 've', -1); await bam(p, 'nhom6', 1); const s = await p.innerText('#sumLines'); ok(/6/.test(s) && /nachos/i.test(s), 'tổng đơn ghi số người và Nachos', s);
  // thanh tóm tắt ở đáy
  await p.evaluate(() => { document.activeElement.blur(); document.querySelector('#tgrid').scrollIntoView(); }); await p.waitForTimeout(400); ok(await p.isVisible('#bar') && /6/.test(await p.textContent('#barWho')) && await p.textContent('#barTot') === await tong(p), 'thanh tóm tắt ở đáy', await p.textContent('#bar'));
  await p.click('#barGo'); await p.waitForTimeout(300); ok(await p.evaluate(() => document.activeElement.id) === 'bName' && await p.isHidden('#bar'), 'bấm Tiếp tục thì tới form, thanh ẩn khi đang gõ');

});

run('Countdown: đặt vé', async (ok, start) => {
  const m = await start(), S = m.S, G = S.gas.cd; let p = await mo(m);
  // lỗi hiện cạnh ô, đổi tiếng thì lỗi đổi theo, không mất gì
  await bam(p, 've', 2); await p.fill('#bName', 'Khách Thử'); await p.fill('#bEmail', 'sai'); await p.click('#submitBtn');
  ok(await p.textContent('.ferr[data-for=email]') !== '' && await p.textContent('.ferr[data-for=phone]') !== '', 'lỗi nằm cạnh ô'); ok(await p.evaluate(() => document.activeElement.id) === 'bPhone', 'con trỏ về ô sai đầu tiên');
  const loi = await p.textContent('.ferr[data-for=email]'); await p.click('[data-lang-btn]');
  ok(await p.textContent('.ferr[data-for=email]') !== loi && /[?&]lang=en/.test(p.url()), 'lỗi đổi sang tiếng Anh'); ok.eq([(await chon(p)).ve, await p.inputValue('#bName'), await p.inputValue('#bEmail'), await tong(p)], [2, 'Khách Thử', 'sai', '700,000 VND'], 'đổi tiếng không mất vé và chữ đã nhập');
  await p.click('[data-lang-btn]'); ok(!/lang=/.test(p.url()), 'về lại tiếng Việt');
  // bấm hai lần liền: một đơn
  await khach(p); S.delay = 250; await p.evaluate(() => { const b = document.querySelector('#submitBtn'); b.click(); b.click(); b.click(); }); await p.waitForSelector('#sheetIn[data-stage=pay]'); S.delay = 0;
  ok.eq(G.orders().length, 1, 'bấm liền ba lần vẫn một đơn');
  // tải lại không tạo đơn mới, vẫn mở được đơn
  await p.reload(); await p.waitForSelector('#resume:not([hidden])'); ok(G.orders().length === 1 && (await p.textContent('#resumeId')).includes(G.orders()[0][0]), 'tải lại trang: vẫn một đơn, có nút xem đơn');
  // câu trả lời rớt giữa đường rồi bấm lại: backend trả đúng đơn cũ
  p = await mo(m); await bam(p, 've', 1); await khach(p, 'rot@example.com'); let lan = 0; S.fail = (k, b) => b.action === 'create' && !lan++ ? 'after' : null;
  await p.click('#submitBtn'); await p.waitForFunction(() => document.querySelector('#formErr').textContent); ok(await p.isEnabled('#submitBtn') && await p.inputValue('#bEmail') === 'rot@example.com', 'mạng rớt: báo lỗi, giữ thông tin, bấm lại được');
  await p.click('#submitBtn'); await p.waitForSelector('#sheetIn[data-stage=pay]'); ok.eq(G.orders().filter(r => r.includes('rot@example.com')).length, 1, 'bấm lại sau khi mạng rớt: không thành hai đơn'); S.fail = null;
  // Google trả trang lỗi HTML
  p = await mo(m); await bam(p, 've', 1); await khach(p); S.fail = (k, b) => b.action === 'create' ? 'html' : null; await p.click('#submitBtn'); await p.waitForFunction(() => document.querySelector('#formErr').textContent); ok(await p.isEnabled('#submitBtn'), 'backend trả lỗi HTML: có báo, không treo'); S.fail = null;
  // mất mạng ngay khi mở trang rồi có lại
  S.fail = () => 'abort'; p = await m.page({ mobile: true, consent: 'no', now: MO }); await p.goto_(U); await p.waitForTimeout(500); ok(await p.locator('.tk').count() === 3 && await p.isVisible('.tk [data-d="1"]'), 'mất mạng: trang vẫn hiện giá và cách đặt'); S.fail = null; await p.evaluate(() => dispatchEvent(new Event('online'))); await p.waitForFunction(() => /\d/.test(document.querySelector('#slotLeft').textContent)); ok(true, 'có mạng lại thì tự cập nhật số chỗ');
  // giá do backend tính: sửa giá trên máy khách không có tác dụng
  const gia = G.orders()[0]; ok(gia.includes(700000), 'tiền do backend tính', gia.map(String));
  // số điện thoại quốc tế
  p = await mo(m, {}, '?lang=en'); await bam(p, 've', 1); await khach(p, 'intl@example.com', '+44 7911 123456'); await p.click('#submitBtn'); await p.waitForSelector('#sheetIn[data-stage=pay]'); ok(/We check|Transfer/.test(await p.textContent('#sheetIn')) && !/[ăđơưạảấầẩẫậắằẳẵặẹẻẽếềểễệỉịọỏốồổỗộớờởỡợụủứừửữựỳỵỷỹ]/i.test((await p.innerText('#sheetIn')).replace(/Hoàng Cầu/g, '')), 'tờ thanh toán tiếng Anh không lẫn tiếng Việt', (await p.innerText('#sheetIn')).slice(0, 900));
  ok.eq(S.errors, [], 'không có lỗi console'); ok.eq([...new Set(S.missing)], [], 'không thiếu file');
});

run('Countdown: hết chỗ, đóng bán, backend cũ', async (ok, start) => {
  const m = await start(), S = m.S, G = S.gas.cd, cho = n => G.setCfg('SO_CHO', n); // Sheet giả lập trống nên số chỗ = SO_CHO
  const base = G.get({ action: 'stats' }).seats; const con = n => cho(base.cap - base.left + n);
  con(3); let p = await mo(m); await bam(p, 've', 3); let g = await goiY(p); ok(!/Nhóm 4/.test(g) && await p.isDisabled('.tk[data-k=nhom4] [data-d="1"]'), 'còn 3 chỗ: không gợi ý vé nhóm', g); ok(await p.isDisabled('.tk[data-k=ve] [data-d="1"]'), 'không chọn quá số chỗ còn');
  // người khác vừa đặt mất chỗ
  await khach(p); con(1); await p.click('#submitBtn'); await p.waitForFunction(() => document.querySelector('#formErr').textContent); ok(/1/.test(await p.textContent('#formErr')) && await p.inputValue('#bName') === 'Khách Thử' && G.orders().length === 0, 'hết chỗ lúc bấm giữ: báo còn 1, giữ thông tin, không tạo đơn', await p.textContent('#formErr'));
  con(0); p = await mo(m); ok(await p.isHidden('#buyer') && await p.isVisible('#closedBox') && await p.isVisible('[data-tim-ve]'), 'hết vé: đóng form, khách cũ vẫn tìm lại vé được', await p.textContent('#closedBox'));
  con(20); const that = G.get; G.get = q => { const r = that.call(G, q); if (r.online != null) r.online = false; return r; };
  p = await mo(m, { now: '2026-12-30T10:00:00+07:00' }); const b = await p.textContent('#closedBox'); ok(/Còn 40 chỗ tại điểm.*Vé đặt trước đã đóng/.test(b) && /450\.000/.test(b) && await p.isHidden('#buyer') && /tại điểm/i.test(await p.textContent('#topCta')), 'đóng đặt trước: chỉ còn vé tại điểm', b); G.get = that;
  p = await mo(m, { now: '2027-01-01T03:00:00+07:00' }); ok(await p.isHidden('#buyer') && await p.getAttribute('#topCta', 'href') === '/events/', 'đã diễn ra', await p.textContent('#closedBox'));
  // hai khách tranh chỗ cuối
  con(1); const [a, c] = [await mo(m), await mo(m)]; for (const [x, e] of [[a, 'a@example.com'], [c, 'c@example.com']]) { await bam(x, 've', 1); await khach(x, e); }
  await Promise.all([a.click('#submitBtn'), c.click('#submitBtn')]); await a.waitForTimeout(700); ok.eq(G.orders().length, 1, 'hai khách tranh một chỗ: một đơn');

  // trang mới chạy với bản Code.gs đang nằm trên web
  const o = await start({ cu: true }); p = await mo(o); await bam(p, 've', 4); await p.click('[data-offer="0"]'); await khach(p); await p.click('#submitBtn'); await p.waitForSelector('#sheetIn[data-stage=pay]');
  const id = o.S.gas.cd.orders()[0][0]; await p.click('#paidBtn'); await p.waitForSelector('#sheetIn[data-stage=wait]'); o.S.gas.cd.confirm(id); await p.evaluate(() => document.dispatchEvent(new Event('visibilitychange'))); await p.waitForSelector('.dv-ve li'); ok(await p.locator('.dv-ve li').count() === 4, 'backend cũ: đặt, báo chuyển, nhận 4 vé');
  await p.click('.x'); await p.click('[data-tim-ve]'); await p.waitForSelector('dialog[open] .tv-acts'); ok(await p.locator('#tvEmail').count() === 0 && /Vé Countdown Party 2027/.test(await p.textContent('dialog[open]')), 'backend cũ: tìm lại vé chỉ cách tìm trong hộp thư');
  ok.eq([...S.errors, ...o.S.errors], [], 'không có lỗi console');
});
