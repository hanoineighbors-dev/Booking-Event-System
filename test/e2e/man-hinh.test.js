/* Chín cỡ màn hình (Task 08): không tràn ngang, nút đủ 44px, ô nhập đủ 16px, mọi ảnh và link nội bộ còn sống.
   Chạy: jekyll build --config _config.yml,test/ngay.yml -d /tmp/hnb-site && node test/e2e/man-hinh.test.js        (CHUP=<thư mục> để chụp lại; thêm 1|2|3 để chạy một phần ba số cỡ màn hình, thêm chữ nữa để chỉ soi trang có chữ đó, ví dụ: 0 /menu/) */
const { run } = require('./may.js'), fs = require('fs'), path = require('path'), SITE = process.env.SITE || '/tmp/hnb-site';
const CO = [320, 360, 375, 390, 430, 768, 1024, 1440, 1920], NOW = '2026-12-23T10:00:00+07:00';
const TRANG = ['/', '/en/', '/events/', '/en/events/', '/menu/', '/en/menu/', '/events/countdown2027/', '/events/countdown2027/?lang=en', '/events/jazzbenxom2026/', '/events/jazzbenxom2026/?lang=en', '/events/dragbrunch/', '/events/dragbrunch/?lang=en',
  '/houses/warm-hands/', '/houses/big-hug/', '/houses/sincerely/', '/en/houses/warm-hands/', '/en/houses/big-hug/', '/en/houses/sincerely/', '/thu/', '/en/letter/', '/menu/#nt/hanoi-neighbors-burger', '/en/menu/#hc/dai-ngan'];
const SUA = ['/', '/en/', '/houses/warm-hands/', '/houses/big-hug/', '/houses/sincerely/', '/en/houses/big-hug/', '/menu/', '/en/menu/', '/events/', '/events/countdown2027/', '/events/jazzbenxom2026/']; // phần sprint này dựng: soi cả cỡ nút
// Trang Jazz bản cũ (đang bán vé, thay ở đợt 2 của Sprint 01) chỉ soi tràn ngang; bản mới có js/chu.js thì soi đủ
const JAZZ_MOI = fs.existsSync(path.join(__dirname, '../../events/jazzbenxom2026/js/chu.js')); if (!JAZZ_MOI) console.log('Trang Jazz đang là bản cũ: chỉ soi tràn ngang');
const soi = (p, sel) => p.evaluate(sel => {
  const W = document.documentElement.clientWidth, r = { tran: document.documentElement.scrollWidth - W, ra: [], nho: [], chu: [] };
  const thay = e => { const s = getComputedStyle(e), b = e.getBoundingClientRect(); return b.width > 1 && b.height > 1 && s.visibility !== 'hidden' && s.opacity !== '0'; }, ten = e => (e.id ? '#' + e.id : e.className || e.tagName).toString().slice(0, 40) + ':' + (e.textContent || '').trim().slice(0, 20);
  const truot = e => { for (; e && e !== document.body; e = e.parentElement) if (/auto|scroll|hidden|clip/.test(getComputedStyle(e).overflowX) && e.id !== 'sheet' && e.id !== 'sheetIn') return true; }; // nằm trong dải vuốt ngang
  const goc = document.querySelector(sel || 'body');
  goc.querySelectorAll('button,summary,input:not([type=radio]):not([type=hidden]),textarea,a[class]').forEach(e => { if (!thay(e) || e.closest('footer,.hp,[aria-hidden=true]')) return; const b = e.getBoundingClientRect(), inl = e.closest('p,small') && getComputedStyle(e).display === 'inline'; if (!inl && (b.height < 43.5 || b.width < 43.5)) r.nho.push(ten(e) + ' ' + Math.round(b.width) + 'x' + Math.round(b.height)); if (/INPUT|TEXTAREA/.test(e.tagName) && parseFloat(getComputedStyle(e).fontSize) < 16) r.chu.push(ten(e)); });
  goc.querySelectorAll('button,h1,h2,h3,p,label,output,b').forEach(e => { if (!thay(e)) return; const b = e.getBoundingClientRect(); if ((b.right > W + 1 || b.left < -1) && !truot(e)) r.ra.push(ten(e) + ' ' + Math.round(b.left) + '..' + Math.round(b.right)); });
  r.ra = r.ra.slice(0, 5); return r;
}, sel);
const phan = (ten, cos) => run('Màn hình ' + cos.join(', '), async (ok, start) => {
  const m = await start();
  for (const w of cos) for (const u of TRANG.filter(x => x.includes(process.argv[3] || ''))) {
    const p = await m.page({ w, h: w < 700 ? 760 : 900, mobile: w < 700, consent: 'no', now: NOW }); await p.goto_(u); await p.waitForTimeout(u.includes('dragbrunch') ? 900 : 250);
    let r = await soi(p); ok(r.tran <= 0, w + ' ' + u + ': không tràn ngang', r.tran); ok(!r.ra.length, w + ' ' + u + ': không có chữ, nút nằm ngoài màn hình', r.ra); ok(!r.chu.length, w + ' ' + u + ': ô nhập đủ 16px', r.chu);
    const sua = SUA.includes(u.split('?')[0]) && (JAZZ_MOI || !/jazz/.test(u)) || u === '/en/events/'; if (sua && w < 1024) ok(!r.nho.length, w + ' ' + u + ': vùng bấm đủ 44px', r.nho);
    if (/countdown/.test(u) || (JAZZ_MOI && /jazz/.test(u))) { // tờ thanh toán và hộp tìm vé
      await p.evaluate(c => { if (c) for (let i = 0; i < 5; i++) document.querySelector('.tk[data-k=ve] [data-d="1"]').click(); }, u.includes('countdown')); r = await soi(p); ok(r.tran <= 0 && !r.ra.length, w + ' ' + u + ': đã chọn vé, có gợi ý, không tràn', r);
      await p.fill('#bName', 'Nguyễn Thị Khách Thử Tên Rất Dài'); await p.fill('#bPhone', '0912345678'); await p.fill('#bEmail', 'mot.dia.chi.email.rat.la.dai.de.thu.bo.cuc@example.com'); await p.click('#submitBtn'); await p.waitForSelector('#sheetIn[data-stage=pay]'); await p.waitForTimeout(80);
      const trong = () => p.evaluate(() => { const s = document.querySelector('#sheet'), b = document.querySelector('#sheetIn'); return [s.scrollWidth - s.clientWidth, b.scrollWidth - b.clientWidth]; }); r = await soi(p, '#sheetIn'); let t = await trong(); ok(t.every(x => x <= 0) && !r.ra.length && (w >= 1024 || !r.nho.length), w + ' ' + u + ': tờ thanh toán', [t, r]);
      await p.click('#paidBtn'); await p.waitForSelector('#sheetIn[data-stage=wait]'); const k = u.includes('countdown') ? 'cd' : 'jz', G = m.S.gas[k]; G.setCfg('SO_CHO', 5000); const o = G.orders(); G.confirm(o[o.length - 1][0]); await p.evaluate(() => document.dispatchEvent(new Event('visibilitychange'))); await p.waitForSelector('.dv-ve li'); await p.waitForTimeout(80); r = await soi(p, '#sheetIn'); t = await trong(); ok(t.every(x => x <= 0) && !r.ra.length && (w >= 1024 || !r.nho.length), w + ' ' + u + ': vé đã xác nhận', [t, r]);
      await p.keyboard.press('Escape'); await p.locator('[data-tim-ve]').first().click(); await p.waitForSelector('#tvEmail'); r = await soi(p, 'dialog[open]'); ok(!r.ra.length && !r.nho.length && !r.chu.length, w + ' ' + u + ': hộp tìm lại vé', r);
    }
    const hop = async (nut, ten) => { await p.locator(nut).first().click(); await p.waitForTimeout(350); r = await soi(p, 'dialog[open]'); ok(r.tran <= 0 && !r.ra.length && !r.nho.length && !r.chu.length, w + ' ' + u + ': ' + ten, r); await p.keyboard.press('Escape'); await p.waitForTimeout(80); };
    if (/houses/.test(u)) { await hop('[data-thiep-mo]', 'tấm thiệp'); await hop('[data-album] a', 'xem ảnh lớn'); }
    if (/#.*\//.test(u)) { r = await soi(p, 'dialog[open]'); ok(!r.ra.length && !r.nho.length, w + ' ' + u + ': trang món', r); await p.click('.ct[open] .ct-nut .dark'); await p.click('.ct[open] [data-dong]'); await p.waitForTimeout(80); await hop('[data-mo-luu]:visible', 'món đã lưu'); }
    await p.context().close();
  }
  ok.eq(m.S.errors, [], 'không có lỗi console'); ok.eq([...new Set(m.S.missing)], [], 'không thiếu file');
});
const chia = +process.argv[2] || 0; phan('', chia ? CO.filter((x, i) => i % 3 === chia - 1) : CO);
if (chia < 2) { // link nội bộ trong mọi trang
  let hong = []; const di = d => fs.readdirSync(d, { withFileTypes: true }).flatMap(f => f.isDirectory() ? di(path.join(d, f.name)) : /\.html$/.test(f.name) ? [path.join(d, f.name)] : []);
  for (const f of di(SITE)) { const s = fs.readFileSync(f, 'utf8').replace(/<script[\s\S]*?<\/script>/g, ''); for (const x of s.matchAll(/(?:href|src)="([^"#?]+)[^"]*"/g)) { const u = new URL(x[1], 'https://hanoineighbors.com/' + path.relative(SITE, f)); if (u.hostname !== 'hanoineighbors.com' || !/^https?:/.test(u.protocol)) continue; let g = path.join(SITE, decodeURIComponent(u.pathname)); if (!fs.existsSync(g) || (fs.statSync(g).isDirectory() && !fs.existsSync(path.join(g, 'index.html')))) hong.push(path.relative(SITE, f) + ' -> ' + u.pathname); } }
  hong = [...new Set(hong)]; console.log(hong.length ? '  ✗ link hỏng: ' + hong.join('\n    ') : 'Link nội bộ: không có link hỏng'); if (hong.length) process.exitCode = 1;
}
