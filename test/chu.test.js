/* Hai thứ tiếng của trang sự kiện có đủ khoá như nhau, và _data/events.yml khớp với từng trang.
   Chạy: node test/chu.test.js */
const fs = require('fs'), path = require('path'), vm = require('vm'), R = path.join(__dirname, '..');
let fails = 0; const ok = (c, m, x) => { if (!c) { fails++; console.log('  ✗', m, x === undefined ? '' : JSON.stringify(x)); } };
const read = f => fs.readFileSync(path.join(R, f), 'utf8');
const diff = (a, b) => a.filter(x => !b.includes(x));
const yml = read('_data/events.yml');
const muc = slug => (yml.split(/^- slug: /m).find(x => x.startsWith(slug)) || '');
const truong = (slug, k) => ((muc(slug).match(new RegExp('^ +' + k + ': (.+)$', 'm')) || [])[1] || '').trim();

for (const [slug, bien, js] of [['countdown2027', 'CD_CONFIG', 'countdown.js'], ['jazzbenxom2026', 'JZ_CONFIG', 'jazz.js']]) {
  const d = 'events/' + slug + '/', w = {}; w.window = w; w.location = { search: '' }; vm.createContext(w);
  for (const f of ['chu.js', 'config.js']) vm.runInContext(read(d + 'js/' + f), w);
  const C = w.EV_CHU, E = w[bien].EVENT, html = read(d + 'index.html'), ve = read(d + 've.html');
  ok(!diff(Object.keys(C.vi), Object.keys(C.en)).length && !diff(Object.keys(C.en), Object.keys(C.vi)).length, slug + ': vi và en đủ khoá', [diff(Object.keys(C.vi), Object.keys(C.en)), diff(Object.keys(C.en), Object.keys(C.vi))]);
  const dung = [...html.matchAll(/data-i18n="([^"]+)"/g)].map(m => m[1]).concat([...html.matchAll(/data-i18n-attr="([^"]+)"/g)].flatMap(m => m[1].split(',').map(x => x.split(':')[1])));
  ok(!diff(dung, Object.keys(C.trang)).length, slug + ': khoá trong HTML đều có bản tiếng Anh', diff(dung, Object.keys(C.trang)));
  ok(!diff(Object.keys(C.trang), dung.concat('title')).length, slug + ': không có bản tiếng Anh thừa', diff(Object.keys(C.trang), dung.concat('title')));
  // biến {…} giống nhau ở hai bên
  for (const k in C.vi) if (typeof C.vi[k] === 'string' && typeof C.en[k] === 'string' && C.vi[k] && C.en[k]) {
    const b = s => [...new Set([...s.matchAll(/\{(\w+)\}/g)].map(m => m[1]))].sort().join();
    ok(b(C.vi[k]) === b(C.en[k]), slug + ': biến trong câu "' + k + '"', [C.vi[k], C.en[k]]);
  }
  const code = read(d + 'js/' + js) + ve, goi = [...code.matchAll(/\bt\('(\w+)'/g)].map(m => m[1]);
  ok(!diff(goi, Object.keys(C.vi)).length, slug + ': câu JavaScript dùng đều có', diff(goi, Object.keys(C.vi)));
  // các file dùng chung (tờ đơn, tìm vé) có câu riêng: trang sự kiện đặt trùng tên khoá là đè mất câu đó
  const chung = {}; for (const f of ['don-ve.js', 'tim-ve.js']) { const x = { HNB: { addText: T => Object.assign(chung, T.vi), esc: 1, money: 1, pad: 1 } }; x.window = x; vm.createContext(x); vm.runInContext(read('assets/js/' + f), x); }
  const trung = Object.keys(C.vi).filter(k => k in chung && !['khiNao', 'oDau', 'loiMang'].includes(k)); ok(Object.keys(chung).length > 20 && !trung.length, slug + ': không trùng khoá với file dùng chung', trung);
  // câu cấm trong giọng thương hiệu
  const viet = JSON.stringify(C.vi) + html; for (const x of ['khuyến mại', 'giảm giá', 'cao cấp', 'thượng hạng']) ok(!viet.toLowerCase().includes(x), slug + ': không dùng chữ "' + x + '"');
  // events.yml, config.js, lich.ics cùng giờ
  const ms = s => new Date(s).getTime(), ics = read(d + 'lich.ics'), z = k => ms((ics.match(new RegExp(k + ':(\\d{8}T\\d{6}Z)')) || [])[1].replace(/(\d{4})(\d\d)(\d\d)T(\d\d)(\d\d)(\d\d)Z/, '$1-$2-$3T$4:$5:$6Z'));
  ok(ms(truong(slug, 'start')) === ms(E.start) && ms(truong(slug, 'end')) === ms(E.end), slug + ': giờ trong events.yml khớp config.js');
  ok(z('DTSTART') === ms(E.start) && z('DTEND') === ms(E.end), slug + ': giờ trong lich.ics khớp config.js');
  ok(/\r\n/.test(ics) && !/[^\r]\n/.test(ics) && ics.split('\r\n').every(l => Buffer.byteLength(l) <= 75), slug + ': lich.ics đúng định dạng (CRLF, dòng tối đa 75 byte)', ics.split('\r\n').filter(l => Buffer.byteLength(l) > 75));
  ok(truong(slug, 'api') === w[bien].API_URL, slug + ': link API khớp'); ok(E.slug === slug && w.EV_SLUG === slug, slug + ': mã sự kiện khớp');
  ok(new RegExp("['\"]" + truong(slug, 'luu') + "['\"]").test(code), slug + ': khoá lưu đơn khớp');
  ok(read(d + 'backend/Code.gs').includes(truong(slug, 'thu').replace(/^Vé /, '')), slug + ': tiêu đề email khớp');
  // cùng một file thì cùng một số ?v= ở mọi trang
  const v = {}; for (const f of ['index.html', 've.html', 'checkin.html']) for (const m of read(d + f).matchAll(/(?:src|href)="([^"?]+)\?v=([^"]+)"/g)) (v[m[1]] = v[m[1]] || new Set()).add(m[2]);
  for (const f in v) ok(v[f].size === 1, slug + ': ?v= của ' + f + ' giống nhau', [...v[f]]);
}
{ // còn vé hay hết vé phải đọc từ Google Sheet: không ghi cứng số chỗ còn lại vào web
  const cung = /(còn|giữ|chỉ còn)\s*(<b>)?\s*\d+\s*(chỗ|vé)|hết vé đặt trước, còn|\d+ seats?( left)? (left|at the door)|sold out online/i;
  for (const f of ['_data/events.yml', 'countdown2027/index.html', 'events/countdown2027/index.html', 'events/countdown2027/js/chu.js']) { const m = read(f).match(cung); ok(!m, f + ': không ghi cứng số chỗ còn lại', m && m[0]); }
}
{ // don-ve.js: hai thứ tiếng đủ khoá
  let T; const w = { HNB: { addText: x => { T = x; }, esc: 1, money: 1, pad: 1 } }; w.window = w; vm.createContext(w); vm.runInContext(read('assets/js/don-ve.js'), w);
  ok(!diff(Object.keys(T.vi), Object.keys(T.en)).length && !diff(Object.keys(T.en), Object.keys(T.vi)).length, 'don-ve.js: vi và en đủ khoá');
  const goi = [...read('assets/js/don-ve.js').matchAll(/\bt\("(\w+)"/g)].map(m => m[1]).filter(k => k !== 'b' && k !== 'shareText'); ok(!diff(goi, Object.keys(T.vi)).length, 'don-ve.js: câu dùng đều có', diff(goi, Object.keys(T.vi)));
}
console.log(fails ? fails + ' LỖI' : 'chu.test.js: TẤT CẢ ĐẠT'); process.exit(fails ? 1 : 0);
