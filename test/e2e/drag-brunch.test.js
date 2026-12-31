/* Trang Drag Brunch: tra cứu một mã đặt chỗ.
   Danh sách công khai (getAll) chỉ có bàn đã giữ, không có mã. Khách nhập mã nào thì trang hỏi máy chủ đúng mã đó (POST action=status).
   Mọi mã trong bài này là mã bịa. */
const { run } = require('./may.js');
const NOW = '2027-01-10T10:00:00+07:00', U = '/events/dragbrunch/?intro=0';
const EV = { id: 'e2027-01-16', label: 'Thứ Bảy 16/1/2027', date: '2027-01-16', time: '11:00 - 13:30', status: 'open', capacity: 0, order: 1, lockedTables: [], tableTypes: {} };
const DA = { code: 'DD-THUXAC1', eventId: EV.id, eventLabel: EV.label, tableIds: 'A5', comboLabel: 'A5 (Khu A)', qty: 2, total: 700000, status: 'confirmed', createdAt: '2027-01-09T03:00:00.000Z' };
const CHO = { code: 'DD-THUCHO2', eventId: EV.id, eventLabel: EV.label, tableIds: 'B2', comboLabel: 'B2 (Khu B)', qty: 2, total: 700000, status: 'pending', createdAt: '2027-01-10T02:00:00.000Z' };
const ghe = b => ({ eventId: b.eventId, tableIds: b.tableIds, communalSeats: '', status: b.status });

run('Drag Brunch: tra cứu mã đặt chỗ', async (ok, start) => {
  const m = await start(), S = m.S;
  const moi = b => b.action === 'status' ? { ok: true, booking: [DA, CHO].find(x => x.code === b.code) || null }
    : b.action === 'getAll' ? { ok: true, events: [EV], menus: [], confirmed: [ghe(DA)], pending: [ghe(CHO)] } : { ok: false, error: 'unknown action: ' + b.action };
  const cu = b => b.action === 'getAll' ? { ok: true, events: [EV], menus: [], confirmed: [DA], pending: [CHO] } : { ok: false, error: 'unknown action: ' + b.action };
  const mo = async u => { const p = await m.page({ mobile: true, consent: 'no', now: NOW }); await p.goto_(u || U); await p.waitForSelector('#date-grid > *', { timeout: 20000 }); return p; };
  const tra = async (p, code) => {
    await p.fill('#check-code', code); await p.press('#check-code', 'Enter');
    await p.waitForFunction(() => { const e = document.getElementById('status-result'); return !e.classList.contains('hidden') && !/^(Đang kiểm tra|Checking)/.test(e.textContent); });
    return p.evaluate(() => { const e = document.getElementById('status-result'); return { c: e.className, t: e.textContent }; });
  };

  for (const [ten, dd] of [['backend mới', moi], ['backend cũ', cu]]) {
    S.dd = dd; const p = await mo(); let r = await tra(p, 'dd-thuxac1');
    ok(/status-confirmed/.test(r.c) && /A5 \(Khu A\)/.test(r.t) && /16\/1\/2027/.test(r.t), ten + ': mã đã xác nhận', r);
    r = await tra(p, CHO.code); ok(/status-pending/.test(r.c) && /B2 \(Khu B\)/.test(r.t) && /7 giờ/.test(r.t) && await p.isVisible('[data-action=cancel-booking]'), ten + ': mã đang chờ, có nút huỷ', r);
    r = await tra(p, 'DD-KHONGCO'); ok(/status-notfound/.test(r.c) && /Không tìm thấy mã DD-KHONGCO/.test(r.t), ten + ': mã không có', r);
  }

  // máy chủ mới: trang không cần mã trong danh sách mà bàn đã giữ vẫn khoá
  S.dd = moi; let p = await mo();
  const b = await p.evaluate(id => ({ khoa: [...takenIds(id)].sort(), ma: State.confirmed.concat(State.pending).filter(x => x.code).length }), EV.id);
  ok.eq(b, { khoa: ['A5', 'B2'], ma: 0 }, 'bàn đã giữ vẫn khoá, danh sách không có mã');
  const n = S.calls.length; await tra(p, DA.code); ok.eq(S.calls.slice(n).map(x => [x.action, x.code]), [['status', DA.code]], 'chỉ hỏi đúng một mã');

  // rớt mạng thì nói là chưa kiểm tra được, không nói sai là không có mã
  S.fail = (k, x) => x.action === 'status' ? 'abort' : null; let r = await tra(p, DA.code); ok(/Chưa kiểm tra được/.test(r.t), 'mất mạng', r);
  p = await mo(U + '&lang=en'); r = await tra(p, DA.code); ok(/could not check code/.test(r.t), 'mất mạng, tiếng Anh', r); S.fail = null;
  ok.eq(S.errors, [], 'không có lỗi console');
});
