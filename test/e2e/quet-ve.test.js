/* Trang quét vé ở cửa Countdown: pop-up kết quả. Camera được thay bằng hàm __quet(mã), phần còn lại là trang thật + Code.gs thật.
   Chạy: jekyll build --config _config.yml,test/ngay.yml -d /tmp/hnb-site && node test/e2e/quet-ve.test.js   (ANH=/thư/mục để lưu ảnh từng pop-up) */
const { run, backend } = require('./may.js');
run('Quét vé Countdown', async (ok, start) => {
  const G = backend('cd'); G.setCfg('PIN', '2027');
  const dat = (name, items) => G.call({ action: 'create', items, buyer: { name, phone: '0912345678', email: 'thu@example.com' } }).orderId;
  const a = dat('Nguyễn Minh Anh', { nhom6: 1 }), b = dat('Trần Bảo Ngọc', { ve: 2 }), c = dat('Lê Quang Huy', { ve: 1 }); [a, b, c].forEach(G.confirm);
  const V = G.sheet('Vé'), ve = id => V.d.filter(r => r[1] === id), ma = r => 'CD27:' + r[6], dong = r => V.d.indexOf(r) + 1;
  V.getRange(dong(ve(c)[0]), 6).setValue('Huỷ');
  const m = await start({ cd: G }), S = m.S, p = await m.page({ mobile: true, dpr: 2 }), quet = x => p.evaluate(t => window.__quet(t), x);
  const pop = async k => { await p.waitForSelector('#pop.' + k + ':not([hidden])'); return p.innerText('#pop'); }, dem = () => S.calls.filter(x => x.op === 'scan').length;
  const anh = async t => { if (process.env.ANH) { await p.waitForTimeout(250); await p.screenshot({ path: process.env.ANH + '/' + t + '.png' }); } };
  p.setDefaultTimeout(5000);
  await p.goto_('/events/countdown2027/checkin.html');
  await p.evaluate(() => { window.Html5Qrcode = function () { this.start = (x, y, cb) => { window.__quet = cb; return Promise.resolve(); }; this.stop = () => { window.__tat = true; return Promise.resolve(); }; this.clear = () => { }; }; });
  await p.fill('#pin', '2027'); await p.fill('#staff', 'Lan'); await p.click('#loginBtn'); await p.waitForSelector('#pScan.on'); await p.click('#camBtn');

  const v = ve(a); S.delay = 500; await quet(ma(v[0])); ok(/Đang kiểm tra/.test(await pop('load')), 'đang chờ mạng: có pop-up chờ'); await anh('0-cho'); S.delay = 0;
  let t = await pop('ok'); ok(/MỜI VÀO/.test(t) && /Nguyễn Minh Anh/.test(t) && /khách 1\/6/.test(t) && /Nachos/.test(t), 'vé hợp lệ: tên, vé, nhắc Nachos', t); await anh('1-moi-vao');
  ok(await p.evaluate(() => document.querySelector('main').inert && document.activeElement.textContent === 'Quét vé tiếp'), 'khoá phần phía sau, nút chính sẵn sàng');
  let n = dem(); await quet(ma(v[1])); ok(dem() === n && V.d[dong(v[1]) - 1][5] === 'Hợp lệ', 'pop-up đang mở: mã khác lọt vào camera không bị ghi nhận');
  await p.click('#pop button:text-is("Quét vé tiếp")'); ok(await p.isHidden('#pop') && !await p.evaluate(() => window.__tat || document.querySelector('main').inert), 'đóng pop-up, camera vẫn bật');
  await quet(ma(v[0])); await p.waitForTimeout(200); ok(dem() === n && await p.isHidden('#pop'), 'vé cũ còn trước camera: không báo nhầm đã vào rồi');
  await quet(ma(v[1])); t = await pop('ok'); ok(/khách 2\/6/.test(t) && !/Nachos/.test(t), 'khách kế tiếp quét được ngay', t); await p.click('#pop button:text-is("Quét vé tiếp")');
  await p.waitForTimeout(2600); await quet(ma(v[1])); t = await pop('bad'); ok(/ĐÃ VÀO RỒI/.test(t) && /check-in lúc \d\d:\d\d/.test(t) && !/rớt mạng/.test(t), 'vé dùng rồi: báo giờ vào', t); await anh('2-da-vao'); await p.click('#pop button:text-is("Quét vé tiếp")');
  V.getRange(dong(ve(b)[1]), 6).setValue('Chờ'); await quet(ma(ve(b)[1])); ok(/CHƯA XÁC NHẬN[\s\S]*Gọi quản lý/.test(await pop('warn')), 'đơn chưa xác nhận'); await anh('3-chua-xac-nhan'); await p.click('#pop button:text-is("Quét vé tiếp")');
  await quet(ma(ve(c)[0])); ok(/VÉ ĐÃ HUỶ/.test(await pop('bad')), 'vé huỷ'); await p.click('#pop button:text-is("Quét vé tiếp")');
  // mạng rớt SAU khi Sheet đã ghi: thử lại thì nhân viên được dặn đây có thể chính là khách này
  S.fail = (k, x) => x.op === 'scan' ? 'after' : null; await quet(ma(ve(b)[0])); ok(/MẠNG LỖI/.test(await pop('bad')), 'mạng lỗi'); await anh('4-mang-loi'); S.fail = null;
  await p.click('#pop button:text-is("Thử lại")'); await p.waitForSelector('text=ĐÃ VÀO RỒI'); ok(/rớt mạng/.test(await p.innerText('#pop')), 'thử lại sau khi rớt mạng: có lời dặn'); await p.click('#pop button:text-is("Quét vé tiếp")');
  G.setCfg('PIN', '3456'); await quet(ma(v[2])); ok(/SAI MÃ PIN/.test(await pop('bad')) && await p.isVisible('text=Vào ca lại'), 'PIN bị đổi giữa ca'); G.setCfg('PIN', '2027'); await p.evaluate(() => { document.querySelector('#pop').hidden = true; document.querySelector('main').inert = document.querySelector('#tabs').inert = false; });
  await quet('https://example.com/<img src=x onerror=alert(1)>'); ok(/KHÔNG CÓ VÉ NÀY/.test(await pop('bad')), 'mã lạ'); await anh('5-khong-co-ve');
  await p.click('#pop button:text-is("Tìm theo tên")'); ok(await p.isVisible('#pFind') && await p.evaluate(() => document.activeElement.id === 'q'), 'mã lạ: sang thẳng ô tìm');
  await p.fill('#q', 'minh anh'); await p.click('#found button[data-id]'); t = await pop('ok'); ok(/khách 3\/6/.test(t) && /Xong/.test(t), 'tab Tìm: cho vào cũng ra pop-up', t); await p.click('#pop >> text=Xong');
  await p.waitForFunction(() => document.querySelectorAll('#found button[data-id]').length === 3); ok(await p.locator('#found .tag.used').count() === 3, 'danh sách tìm cập nhật lại');
  ok.eq(V.d.filter(r => r[5] === 'Đã dùng').length, 4, 'Sheet ghi đúng 4 vé đã vào'); ok.eq(S.errors, [], 'không có lỗi JavaScript');
});
