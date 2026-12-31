// Cho bài thử chạy như đang là 10:00 23/12/2026 (lúc còn bán vé đặt trước), để sự kiện qua rồi thì vẫn đạt. Giống test/e2e/may.js.
const D = Date, LECH = new D(process.env.NGAY || '2026-12-23T10:00:00+07:00') - D.now();
globalThis.Date = class Date extends D { constructor(...a) { super(...(a.length ? a : [D.now() + LECH])); } static now() { return D.now() + LECH; } };
globalThis.Date.lech = LECH;
