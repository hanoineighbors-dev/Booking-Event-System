/* Tab Bán vé ở trang quét vé Countdown (checkin.html, cac-ve.html): trang thật + Code.gs thật trên Sheet giả lập. Mã QR được đọc lại bằng bộ quét của chính trang đó.
   Chạy: jekyll build --config _config.yml,test/ngay.yml -d /tmp/hnb-site && node test/e2e/ban-ve.test.js   (ANH=/thư/mục để lưu ảnh) */
const { run, backend, O } = require('./may.js');
const DIR = O + '/events/countdown2027/';
run('Bán vé tại cửa Countdown', async (ok, start) => {
  const G = backend('cd'); G.setCfg('PIN', '2027'); G.setCfg('SO_CHO', '0'); G.setCfg('CHU_TK', 'NGUYEN VAN A');
  const D = G.sheet('Đơn'), V = G.sheet('Vé'), m = await start({ cd: G }), S = m.S, p = await m.page({ mobile: true, dpr: 2 }); p.setDefaultTimeout(5000);
  const anh = async t => { if (process.env.ANH) { await p.waitForTimeout(200); await p.screenshot({ path: process.env.ANH + '/' + t + '.png', fullPage: true }); } };
  const docQr = (pg, sel) => pg.evaluate(async s => {
    if (!window.Html5Qrcode) await new Promise((r, j) => { const x = document.createElement('script'); x.src = '/events/countdown2027/js/vendor/html5-qrcode.min.js'; x.onload = r; x.onerror = j; document.head.appendChild(x); });
    let h = document.getElementById('docqr'); if (!h) { h = document.createElement('div'); h.id = 'docqr'; h.style.cssText = 'width:600px;position:absolute;left:-9999px'; document.body.appendChild(h); }
    // ảnh thẳng tuyệt đối thì bộ đọc trượt khoảng 1/10 mã; cầm máy hơi nghiêng như thật thì đọc được hết (đã thử 400 mã), nên ở đây xoay nhẹ vài góc
    const c = document.querySelector(s); let loi;
    for (const [goc, k] of [[3, 1], [-5, .9], [8, .8], [-2, 1.1], [12, .85]]) {
      const w = c.width * k, d = document.createElement('canvas'), x = d.getContext('2d'); d.width = d.height = w * 1.35; x.fillStyle = '#fff'; x.fillRect(0, 0, d.width, d.width);
      x.translate(d.width / 2, d.width / 2); x.rotate(goc * Math.PI / 180); x.drawImage(c, -w / 2, -w / 2, w, w);
      const b = await new Promise(r => d.toBlob(r)); try { return await new Html5Qrcode('docqr').scanFile(new File([b], 'q.png', { type: 'image/png' }), false); } catch (e) { loi = e; }
    }
    throw new Error('Không đọc được mã: ' + loi);
  }, sel);
  const chu = s => p.innerText(s), bam = t => p.click('button:text-is("' + t + '"):visible'), don = () => D.getLastRow() - 1;

  const vao = async (pg, ten) => { await pg.goto_('/events/countdown2027/checkin.html'); await pg.fill('#pin', '2027'); await pg.fill('#staff', ten); await pg.click('#loginBtn'); await pg.waitForSelector('#pScan.on'); };
  const tabBan = pg => pg.click('#tabs button[data-p="pDoor"]');
  await vao(p, 'An'); await tabBan(p); await p.waitForSelector('#form:visible'); ok(await p.isVisible('#tabs') && await p.isHidden('#pScan'), 'bán vé là một tab của trang quét vé');
  ok(/Còn 20 chỗ/.test(await chu('#pBan')) && /450\.000đ một người/.test(await chu('#pBan')), 'thấy số chỗ còn và giá ở cửa'); ok(await p.isHidden('#canhCu'), 'backend mới: không cảnh báo');

  // chuyển khoản, 2 vé
  await p.click('#sl button[data-n="2"]'); ok(/900\.000đ/.test(await chu('#tong')), '2 vé = 900.000đ'); await p.fill('#kTen', 'Trần <b>Bảo</b> Ngọc'); await anh('2-chon-ve');
  await bam('Hiện mã chuyển khoản'); await p.waitForSelector('#pTra:visible'); await anh('3-chuyen-khoan');
  const nd = (await chu('#hopTra')).match(/CD[A-Z2-9]{6}/)[0], qr = await docQr(p, '#qrTra');
  ok(qr.includes('0006970432') && qr.includes('112469834') && qr.includes('5406900000') && qr.includes(nd) && /NGUYEN VAN A/.test(await chu('#hopTra')), 'mã chuyển khoản quét ra đúng ngân hàng, số tiền, nội dung', qr);
  ok(don() === 0, 'chưa thu tiền thì chưa ghi đơn'); ok(await p.isHidden('#tabs'), 'đang thu tiền thì không rời màn hình');
  await p.reload(); await p.waitForSelector('#pTra:visible'); ok((await chu('#hopTra')).includes(nd), 'lỡ tải lại trang: quay về đúng đơn đang thu');
  S.fail = (k, x) => x.op === 'door' ? 'after' : null; await bam('Tiền đã về, xuất vé'); await p.waitForSelector('#loiTra:has-text("Mạng rớt")'); ok(don() === 1, 'mạng rớt sau khi Sheet đã ghi'); await anh('4-mang-rot'); S.fail = null;
  await bam('Tiền đã về, xuất vé'); await p.waitForSelector('#pVe:visible'); ok(don() === 1 && V.getLastRow() === 3, 'bấm lại: vẫn một đơn, hai vé');
  ok(D.d[1][0].replace('-', '') === nd && D.d[1][14] === 'Chuyển khoản · nội dung ' + nd && D.d[1][5] === 'Bán tại cửa bởi An' && D.d[1][9] === 900000, 'Sheet: mã đơn trùng nội dung chuyển khoản, đúng tiền, đúng người bán', D.d[1]);
  ok(!await p.$('#pVe .the b b') && /<b>Bảo<\/b>/.test(await chu('#pVe .the')), 'tên khách hiện là chữ thường, không chạy HTML'); await anh('5-ve-qr');

  // khách quét mã trên màn hình
  const link = await docQr(p, '#qrVe'); ok(link === DIR + 'cac-ve.html?t=' + V.d[1][6], 'mã trên màn hình mở trang nhiều vé', link);
  const k = await m.page({ mobile: true, dpr: 2 }); await k.goto(link); await k.waitForSelector('.ve canvas'); ok(await k.locator('.ve').count() === 2 && /2 vé của bạn/.test(await k.innerText('h1')), 'khách thấy đủ 2 vé');
  if (process.env.ANH) await k.screenshot({ path: process.env.ANH + '/6-khach-thay.png', fullPage: true });
  const q2 = await docQr(k, '.ve:nth-child(2) canvas'); ok(q2 === 'CD27:' + V.d[2][6], 'mã từng vé đúng định dạng trang quét vé', q2);
  await k.click('.ve:nth-child(1) a'); await k.waitForSelector('#qr'); ok(k.url().includes('/ve.html?t=' + V.d[1][6]), 'mở riêng từng vé ra trang vé cũ');

  // quét ở cửa
  const c = await m.page({ mobile: true }); c.setDefaultTimeout(5000); await vao(c, 'Hân');
  await c.evaluate(() => { window.Html5Qrcode = function () { this.start = (x, y, cb) => { window.__quet = cb; return Promise.resolve(); }; this.stop = () => Promise.resolve(); this.clear = () => { }; }; });
  await c.click('#camBtn');
  await c.evaluate(t => window.__quet(t), link); await c.waitForSelector('#pop.warn:has-text("MÃ ĐỂ NHẬN VÉ")'); ok(V.d[1][5] === 'Hợp lệ', 'quét nhầm mã nhận vé: nhắc nhân viên, không tính là vào'); await c.click('#pop button');
  await c.evaluate(t => window.__quet(t), q2); await c.waitForSelector('#pop.ok:has-text("MỜI VÀO")'); ok(V.d[2][5] === 'Đã dùng', 'vé bán tại cửa quét vào được'); await c.click('#pop button');
  await c.click('#tabs button[data-p="pStats"]'); await c.waitForSelector('#stats .stat'); ok(/2\/20[\s\S]*chỗ tại cửa/.test(await c.innerText('#stats')), 'trang quét vé: số liệu vẫn chạy', await c.innerText('#stats'));
  await tabBan(c); await c.waitForSelector('#form:visible'); ok(/Còn 18 chỗ/.test(await c.innerText('#pBan')), 'cùng máy đó sang tab Bán vé, số chỗ khớp');

  await bam('Cho 2 khách vào luôn'); await p.waitForSelector('#daVao'); ok(/2 phiếu đồ uống/.test(await chu('#daVao')) && V.d[1][5] === 'Đã dùng', 'cho vào luôn, nhắc phiếu đồ uống'); await anh('7-da-vao');

  // tiền mặt, 3 vé
  await bam('Bán cho khách tiếp theo'); await p.waitForSelector('#conH:has-text("Còn 18 chỗ")'); ok(await p.inputValue('#kTen') === '', 'xoá tên khách cũ');
  await p.click('#sl button[data-n="3"]'); await bam('Tiền mặt'); await bam('Thu tiền mặt'); await p.waitForSelector('#dua'); await bam('Đưa 1.500.000đ'); ok(/Trả lại khách 150\.000đ/.test(await chu('#thoi')), '3 vé, khách đưa 1.500.000đ, trả lại 150.000đ'); await anh('8-tien-mat');
  await bam('Đã nhận đủ tiền, xuất vé'); await p.waitForSelector('#pVe:visible'); ok(D.d[2][14] === 'Tiền mặt' && D.d[2][9] === 1350000 && D.d[2][2] === 'Khách tại cửa', 'Sheet ghi tiền mặt');

  await tabBan(p); await bam('Xem vé đã bán tại cửa'); await p.waitForSelector('#ds button'); const ds = await chu('#pDs'); ok(/1\.350\.000đ\s*Tiền mặt, 3 vé/.test(ds) && /900\.000đ\s*Chuyển khoản, 2 vé/.test(ds) && /An bán/.test(ds), 'đã bán: tổng tiền mặt, chuyển khoản', ds); await anh('9-da-ban');
  await p.click('#ds button >> nth=1'); await p.waitForSelector('#pVe:visible'); ok((await docQr(p, '#qrVe')) === link, 'mở lại vé đã bán để khách quét lại');
  await p.evaluate(() => { window.print = () => { window.__in = document.querySelectorAll('#in section').length; }; }); await bam('In vé giấy'); ok(await p.evaluate(() => window.__in) === 2, 'in đủ 2 vé');
  if (process.env.ANH) await p.pdf({ path: process.env.ANH + '/in.pdf', width: '80mm', height: '130mm' });

  // máy khác vừa bán gần hết
  await tabBan(p); await p.waitForSelector('#conH:has-text("Còn 15 chỗ")'); await p.click('#sl button[data-n="4"]');
  const ban = n => G.call({ action: 'staff', op: 'door', pin: '2027', items: { ve: n }, pay: 'tm', qr: 1 }); ban(8); ban(5);
  await bam('Thu tiền mặt'); await p.waitForSelector('#loiBan:has-text("chỉ còn 2 chỗ")'); ok(await p.isDisabled('#sl button[data-n="3"]'), 'số chỗ mới nhất được hỏi lại trước khi thu tiền');
  await p.click('#sl button[data-n="2"]'); await bam('Thu tiền mặt'); await p.waitForSelector('#pTra:visible'); ban(1); await bam('Đã nhận đủ tiền, xuất vé'); await p.waitForSelector('#loiTra:has-text("Hết chỗ")'); ok(/còn 1 chỗ/.test(await chu('#loiTra')), 'hết chỗ đúng lúc xuất vé: báo trả lại tiền');
  await bam('Quay lại'); await p.waitForSelector('#conH:has-text("Còn 1 chỗ")'); ban(1); await tabBan(p); await p.waitForSelector('#conH:has-text("Đã hết chỗ")'); ok(await p.isHidden('#form'), 'đủ 20 chỗ thì khoá bán'); await anh('10-het-cho');

  // lùi lại sau khi mạng rớt thì đưa sang danh sách, tránh bán lại
  G.setCfg('SO_CHO_CUA', '30'); await tabBan(p); await p.waitForSelector('#form:visible'); await bam('Thu tiền mặt'); await p.waitForSelector('#pTra:visible'); S.fail = (z, x) => x.op === 'door' ? 'abort' : null; await bam('Đã nhận đủ tiền, xuất vé'); await p.waitForSelector('#loiTra:has-text("Mạng rớt")'); S.fail = null;
  await bam('Quay lại'); await p.waitForSelector('#pDs .canh'); ok(/xem trong danh sách/.test(await chu('#pDs')), 'lùi lại sau khi mạng rớt: nhắc xem danh sách');
  await bam('Quay lại bán vé'); await p.waitForSelector('#form:visible'); G.setCfg('PIN', '3456'); await p.click('#nutThu'); await p.waitForSelector('#pop.bad:has-text("SAI MÃ PIN")'); ok(true, 'PIN bị đổi giữa ca: báo vào ca lại'); G.setCfg('PIN', '2027');
  ok.eq(S.errors, [], 'không có lỗi JavaScript'); ok(!S.hits.some(h => /vietqr/.test(h.url)), 'không cần dịch vụ ngoài để vẽ mã');
});
run('Bán vé khi Apps Script chưa cập nhật', async (ok, start) => {
  const G = backend('cd', true); G.setCfg('PIN', '2027'); const m = await start({ cd: G }), p = await m.page({ mobile: true }); p.setDefaultTimeout(5000);
  await p.goto_('/events/countdown2027/checkin.html'); await p.fill('#pin', '2027'); await p.click('#loginBtn'); await p.waitForSelector('#pScan.on'); await p.click('#tabs button[data-p="pDoor"]'); await p.waitForSelector('#canhCu:visible'); ok(true, 'cảnh báo chưa xuất được QR');
  await p.click('button:text-is("Tiền mặt")'); await p.click('#nutThu'); await p.waitForSelector('#pTra:visible'); await p.click('#nutXong'); await p.waitForSelector('#pVe:visible'); ok(/Mời khách vào luôn/.test(await p.innerText('#pVe')) && G.sheet('Vé').d[1][5] === 'Đã dùng', 'vẫn bán được, vé tính là đã vào'); ok.eq(m.S.errors, [], 'không có lỗi JavaScript');
});
