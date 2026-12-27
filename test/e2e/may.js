/* Máy thử: mở bản build của site trong Chromium như thể đang ở https://hanoineighbors.com, nhưng không ra ngoài mạng.
   - Trang, ảnh, css, js: đọc từ thư mục build (mặc định /tmp/hnb-site, đổi bằng biến SITE).
   - Apps Script: chạy Code.gs thật trên Google Sheet giả lập (backend/test/gas-mock.js). Không đụng Sheet thật, không gửi email.
   - Google Form, Analytics, Meta, VietQR: chặn lại và ghi vào `hits` để kiểm tra trang đã gửi gì.
   - Giờ: mọi thứ (trang, Apps Script giả lập) chạy như đang lúc NGAY, mặc định 10:00 23/12/2026 khi cả Jazz lẫn Countdown còn bán.
     Nhờ vậy sự kiện qua rồi thì bài thử vẫn đạt. Bản build cũng phải dựng theo ngày đó: jekyll build --config _config.yml,test/ngay.yml
   Cần Playwright cài sẵn toàn máy (npm i -g playwright). */
const fs = require('fs'), path = require('path');
const { execSync, execFileSync } = require('child_process');
let pw; try { pw = require('playwright'); } catch (e) { pw = require(path.join(execSync('npm root -g').toString().trim(), 'playwright')); }
const ROOT = path.join(__dirname, '..', '..');
const SITE = process.env.SITE || '/tmp/hnb-site';
const O = 'https://hanoineighbors.com';
const MIME = { html: 'text/html; charset=utf-8', css: 'text/css', js: 'text/javascript', svg: 'image/svg+xml', png: 'image/png', jpg: 'image/jpeg', webp: 'image/webp', woff2: 'font/woff2', ics: 'text/calendar; charset=utf-8', xml: 'text/xml', txt: 'text/plain' };
const API = {
  cd: /AKfycbwOO3REABtnwvFQ9DyFWAFgpHYtCOpOJmqB4dqDwDVI8DVFmqGQdiaPUjn4F9-UnXJP0Q/,
  jz: /AKfycbwK9DZAUCwFwpydFp0tuAkzYDtNlvZ1Qc0J1-85_HKKiDlKVZ0wJrlzkpvzM7WXd8PyfQ/,
  dd: /AKfycbxFRpS-6EYa1KXFCIzGk5kS311b3jS5J7nF-qTgAx2E_TYsQDW8LJoiXwJQ5S34orVvpw/
};
const NGAY = process.env.NGAY || '2026-12-23T10:00:00+07:00', LECH = new Date(NGAY) - Date.now();
const lechGio = lech => { const D = Date; globalThis.Date = class Date extends D { constructor(...a) { super(...(a.length ? a : [D.now() + lech])); } static now() { return D.now() + lech; } }; };
class Gio extends Date { constructor(...a) { super(...(a.length ? a : [Date.now() + LECH])); } static now() { return Date.now() + LECH; } }
const SLUG = { cd: 'countdown2027', jz: 'jazzbenxom2026' };

// cu: true = chạy Code.gs đang nằm trên main (bản backend cũ), để chắc trang mới vẫn chạy khi quán chưa cập nhật Apps Script
function backend(k, cu) {
  const { makeGas } = require(path.join(ROOT, 'events', SLUG[k], 'backend/test/gas-mock.js'));
  let code = path.join(ROOT, 'events', SLUG[k], 'backend/Code.gs');
  if (cu) { code = '/tmp/hnb-Code-' + k + '-cu.gs'; fs.writeFileSync(code, execSync('git show ' + (process.env.CU || '829631d') + ':events/' + SLUG[k] + '/backend/Code.gs', { cwd: ROOT })); }
  const G = makeGas({ code, editor: true }); G.g.Date = Gio; G.g.setup();
  G.setCfg = (key, v) => { const c = G.sheet('Cấu hình'), i = c.d.findIndex(r => r[0] === key); if (i < 0) c.appendRow([key, v]); else c.d[i][1] = v; G.cache.delete('cfg'); };
  G.confirm = id => { const s = G.sheet('Đơn'), r = s.d.findIndex(x => x[0] === id) + 1; G.edit('Đơn', r, k === 'cd' ? 11 : 9, 'Đã xác nhận'); };
  G.set = (id, st) => { const s = G.sheet('Đơn'), r = s.d.findIndex(x => x[0] === id) + 1; G.edit('Đơn', r, k === 'cd' ? 11 : 9, st); };
  G.expire = id => { const s = G.sheet('Đơn'), r = s.d.findIndex(x => x[0] === id); s.d[r][k === 'cd' ? 11 : 9] = new Gio(Gio.now() - 6e4); };
  G.orders = () => G.sheet('Đơn').d.slice(1).filter(r => r[0]);
  return G;
}

// phông chữ Google: tải một lần về /tmp để đo bố cục cho đúng. Không có mạng thì trang dùng phông dự phòng.
function font(url) {
  const f = '/tmp/hnb-fonts/' + require('crypto').createHash('md5').update(url).digest('hex');
  if (!fs.existsSync(f)) { fs.mkdirSync('/tmp/hnb-fonts', { recursive: true }); try { execFileSync('curl', ['-sfL', '-m', '15', '-A', 'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 Chrome/130.0 Safari/537.36', '-o', f, url]); } catch (e) { fs.writeFileSync(f, ''); } }
  const b = fs.readFileSync(f); return b.length ? b : null;
}

async function open(o = {}) {
  const browser = o.browser || await pw.chromium.launch();
  const S = { gas: { cd: o.cd || backend('cd', o.cu), jz: o.jz || backend('jz', o.cu) }, dd: o.dd || { ok: true, events: [], menus: [], confirmed: [], pending: [] }, hits: [], errors: [], missing: [], calls: [], fail: null, delay: 0 };
  async function page(p = {}) {
    const ctx = await browser.newContext({ viewport: { width: p.w || 390, height: p.h || 844 }, deviceScaleFactor: p.dpr || 1, isMobile: !!p.mobile, hasTouch: !!p.mobile, reducedMotion: p.reduce === false ? 'no-preference' : 'reduce', permissions: p.noclip ? [] : ['clipboard-read', 'clipboard-write'], locale: p.locale || 'vi-VN', timezoneId: p.tz || 'Asia/Ho_Chi_Minh' });
    if (p.consent) await ctx.addInitScript(v => { try { if (!localStorage.getItem('hnb_do_luong')) localStorage.setItem('hnb_do_luong', v); } catch (e) { } }, p.consent);
    await ctx.route('**/*', async r => {
      const q = r.request(), u = new URL(q.url());
      if (u.protocol === 'data:' || u.protocol === 'blob:') return r.continue();
      if (u.origin === O) {
        let f = path.join(SITE, decodeURIComponent(u.pathname)); if (fs.existsSync(f) && fs.statSync(f).isDirectory()) { if (!u.pathname.endsWith('/')) return r.fulfill({ status: 301, headers: { location: O + u.pathname + '/' + u.search } }); f = path.join(f, 'index.html'); }
        if (!fs.existsSync(f)) { S.missing.push(u.pathname); return r.fulfill({ status: 404, contentType: 'text/html', body: fs.readFileSync(path.join(SITE, '404.html')) }); }
        let body = fs.readFileSync(f);
        // các bài thử đặt vé cần Countdown đang bán: gỡ cờ hết vé, trừ khi mở với { hetVe: true }
        if (!o.hetVe && /\.html$|config\.js$/.test(f)) body = body.toString().replace('hetVe: true', 'hetVe: false').replace(/ data-het-(tag|cta)="[^"]*"/g, '');
        return r.fulfill({ status: 200, contentType: MIME[path.extname(f).slice(1)] || 'application/octet-stream', body });
      }
      if (u.hostname === 'script.google.com') {
        const k = Object.keys(API).find(x => API[x].test(u.pathname)), body = q.method() === 'POST' ? JSON.parse(q.postData()) : Object.fromEntries(u.searchParams);
        S.calls.push({ k, ...body });
        if (S.delay) await new Promise(z => setTimeout(z, S.delay));
        const f = S.fail && S.fail(k, body);
        if (f === 'abort') return r.abort('failed');
        if (f === 'after') { S.gas[k][q.method() === 'POST' ? 'call' : 'get'](body); return r.abort('failed'); } // backend làm xong nhưng câu trả lời rớt giữa đường
        if (f === 'html') return r.fulfill({ status: 200, contentType: 'text/html', body: '<html>Lỗi Google</html>' });
        const res = k === 'dd' ? S.dd : q.method() === 'POST' ? S.gas[k].call(body) : S.gas[k].get(body);
        return r.fulfill({ status: 200, contentType: 'application/json', headers: { 'access-control-allow-origin': '*' }, body: JSON.stringify(res) });
      }
      if (/^fonts\.(googleapis|gstatic)\.com$/.test(u.hostname)) { const b = font(u.href); return b ? r.fulfill({ status: 200, contentType: u.hostname === 'fonts.googleapis.com' ? 'text/css' : 'font/woff2', headers: { 'access-control-allow-origin': '*' }, body: b }) : r.abort(); }
      S.hits.push({ url: u.href, post: q.postData() });
      if (u.hostname === 'img.vietqr.io') return p.noqr ? r.abort() : r.fulfill({ status: 200, contentType: 'image/svg+xml', body: '<svg xmlns="http://www.w3.org/2000/svg" width="280" height="280"><rect width="280" height="280" fill="#eee"/><path d="M30 30h70v70H30zM180 30h70v70h-70zM30 180h70v70H30zM130 130h40v40h-40zM190 190h50v50h-50z" fill="#222"/></svg>' });
      if (u.hostname === 'docs.google.com') return r.fulfill({ status: 200, body: 'ok' });
      return r.abort();
    });
    const pg = await ctx.newPage();
    if (p.now) await pg.clock.setFixedTime(new Date(p.now)); else await ctx.addInitScript(lechGio, LECH);
    pg.on('pageerror', e => S.errors.push(pg.url() + ' :: ' + e.message));
    pg.on('console', m => { if (m.type() === 'error' && !/ERR_FAILED|Failed to load resource|net::/.test(m.text())) S.errors.push(pg.url() + ' :: ' + m.text()); });
    pg.goto_ = (u, w) => pg.goto(O + u, { waitUntil: w || 'load' });
    return pg;
  }
  return { S, page, browser, close: () => browser.close() };
}

function checker(name) {
  let fails = 0; console.log('== ' + name);
  const ok = (c, m, extra) => { if (!c) fails++; if (!c || process.env.V) console.log(c ? '  ✓' : '  ✗', m, !c && extra !== undefined ? '| ' + JSON.stringify(extra) : ''); ok.n++; };
  ok.n = 0;
  ok.eq = (a, b, m) => ok(JSON.stringify(a) === JSON.stringify(b), m, { co: a, can: b });
  ok.end = () => { console.log(fails ? '  ' + fails + '/' + ok.n + ' LỖI' : '  ' + ok.n + ' mục, TẤT CẢ ĐẠT'); process.exitCode = fails ? 1 : 0; };
  return ok;
}
// chạy thân bài thử, có lỗi giữa chừng vẫn đóng trình duyệt và báo hỏng
async function run(name, fn) {
  const ok = checker(name);
  const ts = []; const start = o => { const m = open(o); ts.push(m); return m; };
  try { await fn(ok, start); } catch (e) { ok(false, 'dừng giữa chừng: ' + (e.stack || e).toString().split('\n').slice(0, 4).join(' ')); }
  for (const t of ts) await (await t).close().catch(() => { });
  ok.end();
}
module.exports = { run, backend, O, SITE, ROOT, pw };
