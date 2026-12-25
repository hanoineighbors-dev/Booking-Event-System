/* Nguồn khách: đơn Countdown ghi đúng khách tới từ đâu.
   Chạy: jekyll build --config _config.yml,test/ngay.yml -d /tmp/hnb-site && node test/e2e/nguon.test.js */
const { run } = require('./may.js');
const U = '/events/countdown2027/', QC = '?utm_source=facebook&utm_medium=paid&utm_campaign=countdown-31-12&fbclid=abc123';
const dat = async (p, e) => {
  await p.waitForFunction(() => !/^\s*$/.test(document.querySelector('#slotLeft').textContent));
  await p.evaluate(() => document.querySelector('.tk[data-k=ve] [data-d="1"]').click());
  await p.fill('#bName', 'Khách Thử'); await p.fill('#bPhone', '0912345678'); await p.fill('#bEmail', e); await p.click('#submitBtn'); await p.waitForSelector('#sheetIn[data-stage=pay]');
};
run('Countdown: nguồn khách', async (ok, start) => {
  const m = await start(), G = m.S.gas.cd; let n = 0;
  const thu = async (q, can, o = {}) => {
    const p = await m.page({ mobile: true, consent: o.consent || 'no' }), e = 'n' + (++n) + '@example.com';
    await p.goto(('https://hanoineighbors.com' + (o.u || U) + q), { referer: o.ref }); if (o.truoc) await o.truoc(p);
    await dat(p, e); const r = G.orders().find(x => x.includes(e)); ok.eq(r[19], can, 'nguồn: ' + (q || o.ref || 'vào thẳng')); return p;
  };
  const MB = 'Quảng cáo Meta · countdown-31-12', FB = 'Facebook, Instagram (link thường)';
  await thu(QC, MB); ok.eq(G.sheet('Đơn').get(1, 20), 'Nguồn khách', 'có tiêu đề cột');
  await thu(QC, MB, { u: '/countdown2027/' });
  await thu(QC, MB, { truoc: async p => { await p.goto_('/menu/'); await p.goto_(U + '?fbclid=zzz'); } });
  await thu('?fbclid=abc', FB);
  await thu('', 'Vào thẳng hoặc không rõ');
  await thu('', 'Tìm trên Google', { ref: 'https://www.google.com/' });
  await thu('', 'Từ trang khác của hanoineighbors.com', { ref: 'https://hanoineighbors.com/events/' });
  await thu('?utm_source=%3Dcmd%7C%3Cb%3E&utm_medium=x', 'cmdb / x');
  // nhớ qua tab mới: chỉ khi khách đồng ý
  for (const [c, can] of [['no', 'Vào thẳng hoặc không rõ'], ['yes', MB]]) {
    const p = await m.page({ mobile: true, consent: c }); await p.goto_(U + QC); const p2 = await p.context().newPage(); await p2.goto('https://hanoineighbors.com' + U);
    await dat(p2, 'tab' + c + '@example.com'); ok.eq(G.orders().find(x => x.includes('tab' + c + '@example.com'))[19], can, 'mở tab mới, cookie: ' + c);
    ok(!(await p.evaluate(() => JSON.stringify(localStorage) + JSON.stringify(sessionStorage))).includes('abc123'), 'không lưu fbclid');
  }
  ok.eq(m.S.errors, [], 'không có lỗi JavaScript');
});
run('Trang mới với Apps Script cũ', async (ok, start) => {
  const m = await start({ cu: true }), p = await m.page({ mobile: true, consent: 'no' }); await p.goto_(U + QC); await dat(p, 'cu@example.com'); ok(m.S.gas.cd.orders().length === 1, 'vẫn đặt được');
});
