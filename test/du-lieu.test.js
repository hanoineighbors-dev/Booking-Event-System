// Chạy: jekyll build --config _config.yml,test/ngay.yml -d /tmp/hnb-site && node test/du-lieu.test.js
// Dữ liệu món và nhà có khớp nhau không: id trùng, món gợi ý hay câu tả vị trỏ vào món không có, thiếu ảnh, hai thứ tiếng lệch nhau.
const fs = require('fs'), path = require('path'), SITE = process.env.SITE || '/tmp/hnb-site';
const menuYml = fs.readFileSync(path.join(__dirname, '../_data/menu.yml'), 'utf8');
let fails = 0; const ok = (c, m, x) => { if (!c) fails++; console.log(c ? '  ✓' : '  ✗', m, !c && x !== undefined ? JSON.stringify(x) : ''); };
const doc = u => fs.readFileSync(path.join(SITE, u, 'index.html'), 'utf8'), lay = (s, re) => [...s.matchAll(re)].map(x => x[1]), bo = {};
for (const u of ['menu', 'en/menu']) {
  const s = doc(u), id = lay(s, /<li class="mi" id="([^"]+)"/g), dl = JSON.parse(s.match(/data-menu-dl>([\s\S]*?)<\/script>/)[1]); bo[u] = id;
  ok(id.length > 60 && !id.some(x => /\/$/.test(x)), u + ': món nào cũng có id', id.filter(x => /\/$/.test(x))); ok(new Set(id).size === id.length, u + ': không trùng id trong một nhà', id.filter((x, i) => id.indexOf(x) !== i));
  ok(!lay(s, /<li class="mi" [^>]*data-loai="([^"]*)"/g).includes(''), u + ': món nào cũng có nhãn loại');
  for (const h of ['tt', 'nt', 'hc']) { const n = (s.match(new RegExp('<li class="mi" id="' + h + '/(?:(?!</li>)[\\s\\S])*?class="goi"', 'g')) || []).length, khai = (menuYml.split('- id: ' + h)[1].match(/hay_goi: \[([^\]]*)\]/) || ['', ''])[1].split(',').filter(x => x.trim()).length; ok(khai > 0 && khai <= 7 && n === khai, u + ' ' + h + ': món nào trong hay_goi cũng có tag, nhiều nhất 7', [khai, n]); }
  const mon = new Set(id.concat(Object.keys(dl.an)).map(x => x.slice(3))), le = Object.keys(dl.ghi).filter(x => !mon.has(x)); ok(!le.length, u + ': câu tả vị đều có món', le);
  ok(Object.entries(dl.ghi).every(([, v]) => !v.vi || (u[0] === 'e') || (n => n >= 8 && n <= 18)(v.vi.split(/\s+/).length)), u + ': câu tả vị dài 8 tới 18 chữ', Object.entries(dl.ghi).filter(([, v]) => v.vi && !(n => n >= 8 && n <= 18)(v.vi.split(/\s+/).length)).map(x => x[0]));
  const anh = lay(s, /<img[^>]+src="([^"?]+)/g).filter(x => x[0] === '/' && !fs.existsSync(path.join(SITE, x))); ok(!anh.length, u + ': đủ ảnh món', anh);
  ok(!/<b>[^<]*<\/b><i>K<\/i>/.test(s), u + ': món nào cũng có giá');
}
ok(JSON.stringify(bo.menu) === JSON.stringify(bo['en/menu']), 'hai thứ tiếng cùng một danh sách món');
for (const n of ['warm-hands', 'big-hug', 'sincerely']) for (const d of ['', 'en/']) {
  const s = doc(d + 'houses/' + n), ld = lay(s, /<script type="application\/ld\+json">([\s\S]*?)<\/script>/g).map(x => JSON.parse(x)); ok(ld.some(x => JSON.stringify(x).includes('CafeOrCoffeeShop') || JSON.stringify(x).includes('Restaurant')) && !/aggregateRating|"review"|"geo"/i.test(JSON.stringify(ld)), d + n + ': dữ liệu cho Google đọc được, không có điểm đánh giá hay toạ độ tự nghĩ');
  const thieu = lay(s, /(?:src|href)="(\/assets\/[^"?]+)/g).filter(x => !fs.existsSync(path.join(SITE, x))); ok(!thieu.length, d + n + ': đủ ảnh', thieu);
}
console.log(fails ? fails + ' LỖI' : 'TẤT CẢ ĐẠT'); process.exit(fails ? 1 : 0);
