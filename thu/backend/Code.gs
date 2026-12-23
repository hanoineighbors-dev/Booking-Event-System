/* Người nhận thư của trang /thu/: ghi thư vào đúng Google Form "Thư gửi Nhà (website)", rồi báo lại cho trang là đã nhận.
   Thư vẫn nằm trong Google Form và Google Sheet như trước, không có nơi lưu mới. Không ghi nhật ký nội dung thư.

   VÌ SAO CẦN: khi trang gửi thẳng vào Google Form, trình duyệt không được phép đọc câu trả lời của Google,
   nên trang không biết chắc thư đã vào Form hay chưa. Qua file này thì trang biết chắc.

   CÁCH BẬT (khoảng 5 phút, bằng tài khoản Google của HNB):
   1. Mở Google Form "Thư gửi Nhà (website)" > dấu ba chấm > Apps Script. Xoá hết chữ có sẵn, dán file này vào, lưu.
   2. Chọn hàm `kiemTra` rồi bấm Run, cho phép khi Google hỏi. Nhật ký phải ghi "Đủ câu hỏi".
   3. Deploy > New deployment > Web app. Execute as: Me. Who has access: Anyone. Chép link kết thúc bằng /exec.
   4. Dán link đó vào `thu_api:` trong _config.yml của website. Bỏ trống `thu_api` thì trang quay về cách gửi cũ. */

var TOI_DA = 4000; // số chữ nhiều nhất của một câu trả lời, bằng ô viết thư trên trang

function doPost(e) {
  try {
    var d = JSON.parse(e.postData.contents);
    return tra_(nhan_(d));
  } catch (x) {
    return tra_({ ok: false, code: 'LOI' });
  }
}

function doGet() { return tra_({ ok: true, san_sang: true }); }

function nhan_(d) {
  var o = d && d.o; // { "<mã câu hỏi>": "<câu trả lời>" }
  if (!o || typeof o !== 'object') return { ok: false, code: 'THIEU' };
  var ma = String(d.key || '');
  if (!/^[a-f0-9]{32}$/.test(ma)) return { ok: false, code: 'THIEU' };
  var l = LockService.getScriptLock();
  if (!l.tryLock(10000)) return { ok: false, code: 'BAN' };
  try {
    var c = CacheService.getScriptCache();
    if (c.get('thu_' + ma)) return { ok: true, da_co: true }; // khách bấm gửi lại vì mạng rớt: không ghi lá thứ hai
    var phut = Number(c.get('phut') || 0);
    if (phut >= 30) return { ok: false, code: 'BAN' }; // chặn gửi hàng loạt
    c.put('phut', String(phut + 1), 60);

    var f = form_(), r = f.createResponse(), hoi = cauHoi_(f), co = 0;
    for (var id in o) {
      var q = hoi[id], v = String(o[id] == null ? '' : o[id]).trim();
      if (!q || !v) continue;
      r.withItemResponse(q.tra(v.slice(0, TOI_DA)));
      co++;
    }
    for (var k in hoi) if (hoi[k].batBuoc && !String(o[k] || '').trim()) return { ok: false, code: 'THIEU' };
    if (!co) return { ok: false, code: 'THIEU' };
    r.submit();
    c.put('thu_' + ma, '1', 21600);
    return { ok: true };
  } finally {
    l.releaseLock();
  }
}

function form_() {
  var id = PropertiesService.getScriptProperties().getProperty('FORM_ID'); // chỉ cần khi file này không tạo từ trong Form
  return id ? FormApp.openById(id) : FormApp.getActiveForm();
}

// Mã câu hỏi trên trang (entry.*) chính là mã trong link "điền sẵn" của Form, nên đọc ra từ đó
function cauHoi_(f) {
  var o = {};
  f.getItems().forEach(function (it) {
    var t = it.getType(), q, mau;
    if (t === FormApp.ItemType.TEXT) { q = it.asTextItem(); mau = 'x'; }
    else if (t === FormApp.ItemType.PARAGRAPH_TEXT) { q = it.asParagraphTextItem(); mau = 'x'; }
    else if (t === FormApp.ItemType.MULTIPLE_CHOICE) { q = it.asMultipleChoiceItem(); mau = q.getChoices()[0].getValue(); }
    else return;
    var link = f.createResponse().withItemResponse(q.createResponse(mau)).toPrefilledUrl(), m = link.match(/entry\.(\d+)=/);
    if (m) o[m[1]] = { batBuoc: q.isRequired(), tra: function (v) { return q.createResponse(v); } };
  });
  return o;
}

function tra_(o) { return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON); }

// Chạy tay một lần khi cài. Không gửi thư nào.
function kiemTra() {
  var n = Object.keys(cauHoi_(form_())).length;
  Logger.log(n >= 7 ? 'Đủ câu hỏi' : 'Chỉ thấy ' + n + ' câu hỏi, cần 7. Kiểm tra lại đúng Form chưa.');
}
