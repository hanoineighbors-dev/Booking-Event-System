// Giả lập vừa đủ Google Apps Script (SpreadsheetApp, MailApp, LockService...) để chạy Code.gs bằng Node khi test.
const fs = require('fs'), vm = require('vm'), crypto = require('crypto');
const isDate = v => Object.prototype.toString.call(v) === '[object Date]';
function coerce(v, fmt) {
  if (v == null) return '';
  if (isDate(v)) return new Date(v.getTime());
  if (typeof v === 'number' || typeof v === 'boolean') return fmt === '@' ? String(v) : v;
  v = String(v);
  if (v.startsWith("'")) return v.slice(1);
  if (fmt === '@') return v;
  if (/^=/.test(v)) throw new Error('FORMULA WRITTEN: ' + v);
  if (v.trim() !== '' && /^-?\d+(\.\d+)?$/.test(v.trim())) return Number(v);
  return v;
}
class Sheet {
  constructor(name) { this.name = name; this.d = []; this.fmt = {}; this.validation = null; }
  getName() { return this.name; }
  getLastRow() { for (let r = this.d.length; r >= 1; r--) if ((this.d[r - 1] || []).some(x => x !== '' && x != null)) return r; return 0; }
  getLastColumn() { let m = 0; this.d.forEach(row => row.forEach((x, i) => { if (x !== '' && x != null) m = Math.max(m, i + 1); })); return m; }
  get(r, c) { const row = this.d[r - 1]; const v = row ? row[c - 1] : undefined; return v == null ? '' : (isDate(v) ? new Date(v.getTime()) : v); }
  set(r, c, v) { while (this.d.length < r) this.d.push([]); const row = this.d[r - 1]; while (row.length < c) row.push(''); row[c - 1] = coerce(v, this.fmt[r + ',' + c]); }
  getRange(r, c, nr = 1, nc = 1) { return new Range(this, r, c, nr, nc); }
  getDataRange() { return new Range(this, 1, 1, Math.max(1, this.getLastRow()), Math.max(1, this.getLastColumn())); }
  appendRow(a) { const r = this.getLastRow() + 1; a.forEach((v, i) => this.set(r, i + 1, v)); return this; }
  setFrozenRows() { return this; } hideColumns() { return this; } setColumnWidth() { return this; }
}
class Range {
  constructor(sh, r, c, nr, nc) { Object.assign(this, { sh, r, c, nr, nc }); }
  getValues() { const o = []; for (let i = 0; i < this.nr; i++) { const row = []; for (let j = 0; j < this.nc; j++) row.push(this.sh.get(this.r + i, this.c + j)); o.push(row); } return o; }
  getValue() { return this.sh.get(this.r, this.c); }
  setValues(v) { if (v.length !== this.nr || v.some(row => row.length !== this.nc)) throw new Error('setValues size mismatch'); v.forEach((row, i) => row.forEach((x, j) => this.sh.set(this.r + i, this.c + j, x))); return this; }
  setValue(x) { this.sh.set(this.r, this.c, x); return this; }
  setNumberFormat(f) { for (let i = 0; i < this.nr; i++) for (let j = 0; j < this.nc; j++) this.sh.fmt[(this.r + i) + ',' + (this.c + j)] = f; return this; }
  setFontWeight() { return this; } setDataValidation(v) { this.sh.validation = v; return this; }
  getRow() { return this.r; } getLastRow() { return this.r + this.nr - 1; } getColumn() { return this.c; } getLastColumn() { return this.c + this.nc - 1; } getSheet() { return this.sh; }
}
function makeGas(opts = {}) {
  const lock = { held: false }, fetches = [];
  const props = opts.props || {}, sheets = [new Sheet('Trang tính1')], mails = [], triggers = [], cache = new Map(), logs = [];
  const ss = {
    tz: '', getSheetByName: n => sheets.find(s => s.name === n) || null,
    insertSheet: n => { const s = new Sheet(n); sheets.push(s); return s; },
    setSpreadsheetTimeZone(t) { this.tz = t; }, getUrl: () => 'https://docs.google.com/spreadsheets/d/TEST/edit', toast: m => logs.push('toast:' + m)
  };
  const g = {
    SpreadsheetApp: {
      getActive: () => opts.standalone ? null : ss, getActiveSpreadsheet: () => opts.standalone ? null : ss, flush() { },
      create: () => { ss.getId = () => 'SHEET123'; return ss; },
      openById: id => { if (id !== 'SHEET123') throw new Error('openById: sai mã ' + id); return ss; },
      getUi: () => { if (opts.editor) throw new Error('Cannot call SpreadsheetApp.getUi() from this context.'); return { alert: m => logs.push('alert:' + m), createMenu() { return { addItem() { return this; }, addSeparator() { return this; }, addToUi() { } }; } }; },
      newDataValidation: () => ({ requireValueInList(l) { this.l = l; return this; }, setAllowInvalid(v) { this.strict = !v; return this; }, setHelpText() { return this; }, build() { return { list: this.l, strict: this.strict }; } }),
    },
    PropertiesService: { getScriptProperties: () => ({ getProperty: k => props[k] || null, setProperty: (k, v) => { props[k] = v; } }) },
    CacheService: { getScriptCache: () => ({ get: k => cache.has(k) ? cache.get(k) : null, put: (k, v) => cache.set(k, v), remove: k => cache.delete(k) }) },
    // khoá không lồng nhau: lấy khoá khi đang giữ là lỗi (tránh treo trên Apps Script thật)
    LockService: { getScriptLock: () => ({ tryLock() { if (lock.held) throw new Error('LOCK NESTED'); lock.held = true; return true; }, waitLock() { if (lock.held) throw new Error('LOCK NESTED'); lock.held = true; }, releaseLock() { lock.held = false; } }) },
    UrlFetchApp: { fetch: (url, o) => { fetches.push({ url, body: JSON.parse(o.payload) }); const r = (opts.momo || (() => ({ resultCode: 99, message: 'no mock' })))(url, JSON.parse(o.payload)); return { getContentText: () => JSON.stringify(r), getResponseCode: () => 200 }; } },
    ScriptApp: { getProjectTriggers: () => triggers, newTrigger: fn => ({ forSpreadsheet() { return this; }, onEdit() { this.kind = 'edit'; return this; }, create() { triggers.push({ getHandlerFunction: () => fn }); } }) },
    Utilities: {
      sleep() { }, getUuid: () => crypto.randomUUID(), Charset: { UTF_8: 'UTF-8' },
      // như Apps Script: trả mảng byte có dấu (-128..127)
      computeHmacSha256Signature: (v, k) => Array.from(crypto.createHmac('sha256', Buffer.from(k, 'utf8')).update(Buffer.from(v, 'utf8')).digest()).map(b => b > 127 ? b - 256 : b),
      formatDate: (d, tz, f) => { const p = Object.fromEntries(new Intl.DateTimeFormat('en-GB', { timeZone: tz, hour: '2-digit', minute: '2-digit', day: '2-digit', month: '2-digit', hourCycle: 'h23' }).formatToParts(d).map(x => [x.type, x.value])); return p.hour + ':' + p.minute + ' ' + p.day + '/' + p.month; }
    },
    MailApp: { sendEmail: o => mails.push(o), getRemainingDailyQuota: () => (opts.quota == null ? 100 : opts.quota) - mails.length },
    ContentService: { createTextOutput: s => ({ s, setMimeType() { return this; } }), MimeType: { JSON: 'json' } },
    Logger: { log: m => logs.push('log:' + m) },
    Session: { getEffectiveUser: () => ({ getEmail: () => 'chu-sheet@example.com' }) },
    console: { log: (...a) => logs.push(a.join(' ')), error: (...a) => { logs.push('ERR ' + a.join(' ')); if (opts.loud) console.error(...a); } },
  };
  vm.createContext(g);
  vm.runInContext(fs.readFileSync(opts.code, 'utf8'), g, { filename: 'Code.gs' });
  const call = p => JSON.parse(g.doPost({ postData: { contents: JSON.stringify(p) }, parameter: {} }).s);
  const ipn = (p, q) => g.doPost({ postData: { contents: JSON.stringify(p) }, parameter: q || { action: 'momoIpn' } }).s;
  const get = p => JSON.parse(g.doGet({ parameter: p }).s);
  const edit = (sheetName, row, col, value) => { const sh = ss.getSheetByName(sheetName); sh.set(row, col, value); g.onEditInstalled({ range: sh.getRange(row, col) }); };
  return { g, ss, sheets, mails, triggers, cache, logs, call, get, edit, ipn, fetches, props, lock, sheet: n => ss.getSheetByName(n) };
}
module.exports = { makeGas };
