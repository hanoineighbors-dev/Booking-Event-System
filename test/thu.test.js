// Chạy: node test/thu.test.js  (Node 18+, không cần cài gì)
// Người nhận thư của trang /thu/ (thu/backend/Code.gs): ghi đúng câu trả lời vào Google Form, không ghi hai lần, không nhận thư trống.
const fs = require('fs'), path = require('path'), vm = require('vm'), ROOT = path.join(__dirname, '..');
let fails = 0; const ok = (c, m, x) => { if (!c) fails++; console.log(c ? '  ✓' : '  ✗', m, !c && x !== undefined ? JSON.stringify(x) : ''); };
const khung = fs.readFileSync(path.join(ROOT, '_includes/trang-thu.html'), 'utf8'), MA = [...new Set([...khung.matchAll(/name="entry\.(\d+)"/g)].map(x => x[1]))];
const [NHA, THU, CAM] = ['27783590', '1763750186', '69624864'];

function may(o = {}) {
  const nhan = [], cache = new Map();
  const cau = MA.map(id => { const chon = id === NHA ? ['Warm Hands - 114 Tuệ Tĩnh', 'Big Hug - 8 Nguyễn Thiếp'] : id === CAM ? ['Ấm lòng', 'Bình thường', 'Chưa vui'] : null, q = { id, isRequired: () => id === NHA || id === THU, getChoices: () => chon.map(v => ({ getValue: () => v })), createResponse: v => { if (chon && !chon.includes(v)) throw new Error('Invalid response'); return { id, v }; } }; return { getType: () => chon ? 'MC' : id === THU ? 'PT' : 'T', asTextItem: () => q, asParagraphTextItem: () => q, asMultipleChoiceItem: () => q }; });
  const form = { getItems: () => cau, createResponse: () => { const l = []; return { withItemResponse(x) { l.push(x); return this; }, toPrefilledUrl: () => 'https://docs.google.com/forms/d/e/X/viewform?usp=pp_url&entry.' + l[0].id + '=x', submit() { if (o.hong) throw new Error('Form đóng'); nhan.push(Object.fromEntries(l.map(x => [x.id, x.v]))); } }; } };
  const g = { FormApp: { ItemType: { TEXT: 'T', PARAGRAPH_TEXT: 'PT', MULTIPLE_CHOICE: 'MC' }, getActiveForm: () => form, openById: () => form }, PropertiesService: { getScriptProperties: () => ({ getProperty: () => null }) }, LockService: { getScriptLock: () => ({ tryLock: () => !o.ban, releaseLock() { } }) }, CacheService: { getScriptCache: () => ({ get: k => cache.get(k) || null, put: (k, v) => cache.set(k, v) }) }, ContentService: { MimeType: { JSON: 1 }, createTextOutput: t => ({ t, setMimeType() { return this; } }) }, Logger: { log: t => { g.nk = t; } } };
  vm.createContext(g); vm.runInContext(fs.readFileSync(path.join(ROOT, 'thu/backend/Code.gs'), 'utf8'), g);
  return { nhan, g, gui: x => JSON.parse(g.doPost({ postData: { contents: typeof x === 'string' ? x : JSON.stringify(x) } }).t) };
}
const la = { [NHA]: 'Big Hug - 8 Nguyễn Thiếp', [THU]: 'Bánh ngon, ghế hơi cứng.', [CAM]: 'Ấm lòng' }, key = 'a'.repeat(32);
console.log('== nhận thư');
let m = may(); ok(m.gui({ key, o: la }).ok && m.nhan.length === 1, 'nhận một lá'); ok(JSON.stringify(m.nhan[0]) === JSON.stringify(la) || Object.keys(la).every(k => m.nhan[0][k] === la[k]), 'đúng câu trả lời vào đúng câu hỏi', m.nhan[0]);
ok(m.gui({ key, o: la }).ok && m.nhan.length === 1, 'gửi lại cùng một lá: không ghi lần hai'); ok(m.gui({ key: 'b'.repeat(32), o: la }).ok && m.nhan.length === 2, 'lá khác: ghi');
ok(!m.gui({ key: 'c'.repeat(32), o: { ...la, [THU]: '  ' } }).ok && !m.gui({ key: 'c'.repeat(32), o: { [THU]: 'x' } }).ok && m.nhan.length === 2, 'thư trống hoặc chưa chọn nhà: không nhận');
ok(!m.gui({ key: 'x', o: la }).ok && !m.gui('hỏng').ok && !m.gui({}).ok, 'dữ liệu lạ: báo lỗi, không sập'); ok(!m.gui({ key: 'd'.repeat(32), o: { ...la, [NHA]: 'Nhà lạ' } }).ok, 'nhà không có trong Form: báo lỗi');
ok(m.gui({ key: 'e'.repeat(32), o: { ...la, 999: 'lạ' } }).ok && !('999' in m.nhan[m.nhan.length - 1]), 'câu hỏi lạ: bỏ qua'); ok(m.gui({ key: 'f'.repeat(32), o: { ...la, [THU]: 'x'.repeat(9000) } }).ok && m.nhan.pop()[THU].length === 4000, 'thư quá dài: cắt ở 4000 chữ');
ok(!may({ hong: true }).gui({ key, o: la }).ok, 'Form không nhận: trang được báo lỗi'); ok(may({ ban: true }).gui({ key, o: la }).code === 'BAN', 'đang bận: báo để khách thử lại');
{ const h = may({ hong: true }); h.gui({ key, o: la }); ok(!h.gui({ key, o: la }).ok, 'lần trước hỏng thì lần sau không bị coi là đã nhận'); }
{ const n = may(); let c = 0; for (let i = 0; i < 40; i++) if (n.gui({ key: String(i).padStart(32, '0'), o: la }).ok) c++; ok(c === 30, 'mỗi phút nhiều nhất 30 lá', c); }
{ const k = may(); k.g.kiemTra(); ok(/Đủ/.test(k.g.nk) && !k.nhan.length, 'kiemTra không gửi thư nào', k.g.nk); }
console.log(fails ? fails + ' LỖI' : 'TẤT CẢ ĐẠT'); process.exit(fails ? 1 : 0);
