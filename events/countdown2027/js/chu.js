/* Chữ của trang Countdown 2027.
   trang: bản tiếng Anh của index.html, khoá nằm ở data-i18n / data-i18n-attr. Bản tiếng Việt viết thẳng trong HTML.
   vi, en: câu do JavaScript hiện ra (HNB.t). Hai bên phải đủ khoá như nhau: node test/chu.test.js
   Giá, số chỗ, giờ giữ trong ngoặc {…} lấy từ Google Sheet. */
(function () {
'use strict';
function nhieu(n, mot, so) { return n + ' ' + (n === 1 ? mot : so || mot + 's'); } // 1 seat, 2 seats
window.EV_CHU = {
  trang: {
    title: 'Countdown Party 2027 · A Hug Through The Year · Hanoi Neighbors',
    boQua: 'Skip', veSk: '← Events', veSkA: 'Back to all events', linkSk: '/en/events/', linkNha: '/en/',
    dj: 'DJ Half Life', coldcut: 'Cold cuts on the house', phaohoa: 'Fireworks at 00:00',
    lede: 'One big hug for the year behind us, then we count down to 2027 together at a neighbor’s place.',
    clockA: 'Time left until midnight', ngay: 'days', gio: 'hours', phut: 'mins', giay: 'secs',
    khiNao: 'When', oDau: 'Where',
    chip4: 'Come as 4 · one ticket on us', chip6: 'Come as 6 · nachos on us too',
    chuyen: 'The last night of the year',
    quote: '“Some days this year were lovely, some were heavy. On the last night we open the 6th floor, pour you a drink and wait with open arms. Come on up, neighbor, and let one hug hold the whole year.”',
    demAy: 'What’s on', demAyH: 'The last hours of 2026',
    g1: '<b>Doors open</b><span>Find a spot, say hi to old friends and the ones you are about to make.</span>',
    g2: '<b>Cold cuts on the house · Notes for 2027</b><span>Until 23:00. A shared table to graze from, and a few lines to send to the new year.</span>',
    g3: '<b>DJ Half-life</b><span>The music goes up, the chairs empty, the floor fills.</span>',
    g4: '<b>Countdown to 2027 · Fireworks</b><span>Ten, nine, eight… we all shout it, the fireworks go off, then hug whoever is next to you.</span>',
    daGiu: 'Seats already taken',
    giaVe: 'Tickets',
    veSub: 'Every ticket includes 1 drink. Already booked? Your tickets are right here.',
    veSubBan: 'Book ahead for <b data-so="gia">350,000 VND</b>, or pay <b data-so="giaCua">450,000 VND</b> at the door. Every ticket includes 1 drink. There are only <b><span data-so="cap">80</span> seats to book ahead</b>, until the end of 29 Dec. You pay by bank transfer, we check it, then your QR tickets arrive by email and on this page.',
    veSubCua: 'Seats left at the door: <b data-so="door"></b>. Tickets are <b data-so="giaCua">450,000 VND</b> each, 1 drink included. Already booked? Your tickets are still right here.',
    veSubHet: 'Every seat for this night is taken. Thank you, neighbors! Already have a ticket? It is still right here.',
    timVe: 'Already booked? Find my tickets',
    nguoiDat: 'Your details', ten: 'Full name', sdt: 'Phone number <small>(any country, with the country code)</small>', email: 'Email <small>(we send your tickets here)</small>',
    loiNhan: 'A note for us <small>(optional)</small>', loiNhanP: 'Who you would like to sit near, any allergies, or just a hello',
    tong: 'Total',
    fine: 'We hold your seats for <b id="holdH">12</b> hours while you make the transfer. After that they go back to other neighbors.',
    hoiNhanh: 'Quick questions', truocKhi: 'Before you come up',
    q1: 'How long after paying do I get my ticket?', a1: 'We check our account and confirm on the same day, usually within a few hours. Your tickets then show up on this page and in your email. You can come back here any time to see your booking.',
    q2: 'Can I book for a whole group?', a2: 'Yes, and the more the merrier: a Group of 4 pays for 3, a Group of 6 pays for 5 and gets a plate of Nachos Xá Xíu Hầm (braised char siu nachos) on us. Everyone gets their own QR code, so just forward each person their ticket link.',
    q3: 'Can I buy at the door?', a3: 'Yes, if there are seats left that night, for <b data-so="giaCua">450,000 VND</b> each. The latest number is in the Tickets section on this page.',
    a3Ban: 'Yes, if there are seats left that night, for <b data-so="giaCua">450,000 VND</b>. Booking ahead is <b data-so="gia">350,000 VND</b> and safer, but seats are limited and booking ends on 29 Dec.',
    a3Cua: 'Yes. Seats left at the door: <b data-so="door"></b>, at <b data-so="giaCua">450,000 VND</b> each. Doors open at 20:30 on 31 Dec, so come a little early.',
    a3Het: 'This night is sold out, door tickets included. Message us to ask about last minute seats.',
    q4: 'Can I get a refund?', a4: 'Tickets are not refundable, but you are welcome to pass yours on. Just forward the ticket link.',
    q5: 'Is a drink included?', a5: 'Yes, every ticket includes 1 drink. From 21:00 to 23:00 there are also cold cuts on the house for everyone.',
    q6: 'What should I wear?', a6: 'Whatever makes you feel good. A little sparkle suits the last night of the year.',
    q7: 'I lost my ticket email', a7: 'Tap <button type="button" class="dv-find" data-tim-ve>Find my tickets</button> and enter the email you booked with. If you booked on this device, your booking shows up right there.',
    q8: 'I paid, but my booking says the hold has ended', a8: 'Please do not pay again. Message us with your booking code and we will match your transfer.',
    q9: 'Can I pay without a Vietnamese bank account?', a9: 'We take payment by Vietnamese bank transfer. If you do not have an account here, message us before you book and we will help you find a way.',
    slogan: 'Make yourself at home.', suKienKhac: 'Other events', trangChu: 'Home', nhanXom: 'Message us'
  },
  vi: {
    khiNao: 'Thứ Năm 31.12.2026 · Mở cửa 20:30', oDau: 'Sincerely, Hanoi Neighbors · Tầng 6, 131 Hoàng Cầu, Hà Nội',
    banThu: 'BẢN THỬ · dữ liệu giả', toiKhoanh: 'tới khoảnh khắc 00:00 · 01.01.2027', namMoi: 'Chúc mừng năm mới, hàng xóm!', henSau: 'Hẹn bạn ở lần đếm ngược sau.',
    veLe: 'Vé lẻ', nhom: 'Nhóm {n}', venguoi: '/ người', vennguoi: '/ {n} người', veMoi: '{n} vé nhà mời',
    tag1: '', tag: '', desc1: '', desc: '', descPerk: '', // tiếng Việt: dùng thẳng chữ trong Google Sheet
    cua: 'Mua ở cửa (nếu còn): {tien}', soLuong: 'Số lượng {ten}', bot: 'Bớt một', them: 'Thêm một',
    hetCho: 'Không còn đủ chỗ cho {n} người', conIt: 'Nhà chỉ còn {n} chỗ', toiDa: 'Mỗi đơn tối đa {n}, bạn đi đông hơn thì chọn thêm vé nhóm nhé', toiDaNhom: 'Mỗi đơn tối đa {n}',
    vuiHon: 'Đi cùng nhau vui hơn!', doiTk: 'Đổi sang {ten}, bạn tiết kiệm được <b>{tien}</b>', doiQua: 'Đổi sang {ten}, vẫn {nguoi} người', themNguoi: 'Rủ thêm 1 người là thành {ten}, tổng tiền {tien}',
    tienGiu: 'vẫn <b>{tien}</b>', tienConLai: 'chỉ còn <b>{tien}</b>', kemQua: ', có thêm {qua} nhà mời',
    nutNhom: 'Đổi sang vé nhóm', nutDoi: 'Đổi sang {ten}', nutThem: 'Thêm 1 người', va: ' + ',
    doiXong: 'Đã đổi sang {ten}: {nguoi} người, tổng {tien}.', goiY: 'Đi 4 người thì chọn <b>Nhóm 4</b>, nhà mời 1 vé. Đi 6 người còn có thêm Nachos Xá Xíu Hầm.',
    chuaChon: 'Bạn chưa chọn vé nào.', nguoi: 'Tổng {n} người', nhaMoi: 'Nhà mời', veN: '{n} vé', gom: 'Mỗi người 1 đồ uống',
    thanhNguoi: '{n} người', thanhMoi: ' · {n} vé nhà mời', tiepTuc: 'Tiếp tục đặt vé',
    con: 'Còn <b>{n} chỗ</b> đặt trước, nhận tới hết {ngay}.', conNong: 'Còn <b>{n} chỗ</b> đặt trước, bạn rủ hội nhanh tay nhé.', dongRoi: 'Vé đặt trước đã đóng.', hetNam: 'Đêm đếm ngược đã qua.',
    boxCho: 'Chúng mình đang xem số chỗ còn lại, bạn chờ một chút nhé.', boxDong: 'Vé đặt trước đã đóng. Vé tại cửa {tien} một người nếu còn chỗ, bạn nhắn cho Xóm để hỏi trước khi tới nhé.',
    // hết hoặc đóng đặt trước, còn chỗ tại điểm
    cuaHet: 'Vé đặt trước đã hết.', cuaDong: 'Vé đặt trước đã đóng.', cuaCon: 'Còn <b>{n} chỗ</b> tại điểm.', cuaH: 'Còn {n} chỗ tại điểm', cuaP: 'Vé tại điểm {tien} một người, đã gồm 1 đồ uống. Nhà mở cửa 20:30 tối 31.12 ở tầng 6, 131 Hoàng Cầu, bạn tới sớm một chút nhé.', ctaDiem: 'Vé tại điểm', ctaDiemTo: 'Còn {n} chỗ tại điểm',
    boxQua: 'Đêm đếm ngược đã qua. Cảm ơn hàng xóm đã ôm nhau qua năm mới. Có đêm mới, chúng mình báo bạn trước nhé.',
    sachH: 'Đã hết vé', sachP: 'Vé đặt trước và vé tại điểm đều đã có chủ, cảm ơn hàng xóm nhiều! Bạn muốn hỏi chỗ trống phút cuối thì nhắn cho Xóm nhé.', ctaHet: 'Hết vé', ctaHetTo: 'Đã hết vé',
    ctaDat: 'Đặt vé', ctaDatTo: 'Đặt vé trước · {tien}', ctaCua: 'Vé tại cửa', ctaCuaTo: 'Xem thông tin vé tại cửa', ctaQua: 'Sự kiện', ctaQuaTo: 'Xem sự kiện khác',
    loiTen: 'Cho chúng mình biết tên bạn nhé', loiSdt: 'Số điện thoại chưa đúng. Số nước ngoài thì bạn ghi kèm mã quốc gia, ví dụ +65', loiEmail: 'Email chưa đúng, vé sẽ gửi về đây',
    loiVe: 'Bạn chọn ít nhất một vé ở trên giúp chúng mình.', loiFull: 'Nhà chỉ còn {n} chỗ. Bạn chỉnh lại số lượng giúp nhé.', loiClosed: 'Cổng đặt vé online đã đóng. Hẹn bạn ở cửa nhé.', loiBusy: 'Đang đông người đặt, bạn thử lại sau vài giây nhé.',
    loiChung: 'Có gì đó chưa ổn, bạn thử lại giúp nhé.', loiMang: 'Mạng chập chờn, bạn thử lại giúp nhé.', dangGiu: 'Đang giữ chỗ…', giuCho: 'Giữ chỗ & chuyển khoản', loiLoad: 'Chưa lấy được số chỗ mới nhất. Bạn vẫn đặt được, Nhà sẽ kiểm tra lại chỗ khi giữ.', loiCua: 'Chưa lấy được số chỗ mới nhất.',
    shareText: 'Vé đêm giao thừa ở Hanoi Neighbors của bạn đây',
    momoNut: 'Trả ngay bằng ví MoMo', momoP: 'Mở app MoMo, số tiền điền sẵn. Trả xong là vé hiện ngay, không cần chờ Nhà kiểm tra.', momoHoac: 'hoặc chuyển khoản ngân hàng', momoMo: 'Đang mở MoMo…', momoChua: 'MoMo chưa nhận được thanh toán. Bạn thử lại hoặc chuyển khoản ngân hàng nhé.', momoLoi: 'MoMo chưa mở được, bạn thử lại hoặc chuyển khoản ngân hàng nhé.',
    // trang vé ve.html
    veTitle: 'Vé · Countdown Party 2027 · Hanoi Neighbors', veTim: 'Đang tìm vé của bạn…', veLink: 'Đường link vé chưa đúng. Bạn mở lại từ email hoặc trang đặt vé giúp nhé.', veKhong: 'Không tìm thấy vé', veMang: 'Mạng chập chờn, bạn tải lại trang giúp nhé.',
    veDung: 'Vé đã vào cửa lúc {gio}', veOk: 'Đưa mã này cho nhân viên ở cửa', veCho: 'Vé sẽ dùng được khi đơn được xác nhận', veHuyRoi: 'Vé đã bị huỷ',
    veKhi: 'Khi nào', veO: 'Ở đâu', veLuu: 'Lưu ý', veLuuP: 'Mỗi mã dùng một lần. Lưu ảnh vé phòng khi mạng yếu.', veMa: 'Mã vé', veAnh: 'Lưu ảnh vé', veGui: 'Gửi vé cho bạn đi cùng', veLich: 'Lưu vào lịch', veQua: '+ {qua} nhà mời', veFoot: 'A hug through the year · Tự nhiên như ở nhà'
  },
  en: {
    khiNao: 'Thursday, 31 Dec 2026 · Doors open 20:30', oDau: 'Sincerely, Hanoi Neighbors · 6th floor, 131 Hoàng Cầu, Hanoi',
    banThu: 'TEST VERSION · sample data', toiKhoanh: 'until 00:00 · 1 January 2027', namMoi: 'Happy new year, neighbor!', henSau: 'See you at the next countdown.',
    veLe: 'Single ticket', nhom: 'Group of {n}', venguoi: '/ person', vennguoi: '/ {n} people', veMoi: function (v) { return nhieu(v.n, 'ticket') + ' on us'; },
    tag1: 'Bring friends, one is on us', tag: 'Come as {n} · {moi} on us', desc1: 'One spot at the countdown party, 1 drink included. Cold cuts on the house from 21:00 to 23:00.', desc: '{n} people, pay for {tra}. 1 drink each.', descPerk: ' Plus {qua} on us for the table.',
    cua: 'At the door (if any are left): {tien}', soLuong: 'Number of tickets: {ten}', bot: 'One less', them: 'One more',
    hetCho: 'Not enough seats left for {n}', conIt: function (v) { return 'Only ' + nhieu(v.n, 'seat') + ' left'; }, toiDa: 'Up to {n} per booking. For a bigger party, add a group ticket', toiDaNhom: 'Up to {n} per booking',
    vuiHon: 'Better together!', doiTk: 'Switch to {ten} and keep <b>{tien}</b> in your pocket', doiQua: 'Switch to {ten}, still {nguoi} people', themNguoi: 'Bring 1 more friend and make it {ten}, total {tien}',
    tienGiu: 'still <b>{tien}</b>', tienConLai: 'only <b>{tien}</b>', kemQua: ', with {qua} on us',
    nutNhom: 'Switch to a group ticket', nutDoi: 'Switch to {ten}', nutThem: 'Add 1 friend', va: ' + ',
    doiXong: 'Switched to {ten}: {nguoi} people, total {tien}.', goiY: 'Coming as 4? Pick <b>Group of 4</b> and one ticket is on us. Come as 6 and there are nachos too.',
    chuaChon: 'No tickets picked yet.', nguoi: function (v) { return nhieu(v.n, 'person', 'people') + ' in total'; }, nhaMoi: 'On us', veN: function (v) { return nhieu(v.n, 'ticket'); }, gom: '1 drink per person',
    thanhNguoi: function (v) { return nhieu(v.n, 'person', 'people'); }, thanhMoi: ' · {n} on us', tiepTuc: 'Continue',
    con: '<b>{n} seats</b> left to book ahead, until the end of {ngay}.', conNong: function (v) { return '<b>' + nhieu(v.n, 'seat') + '</b> left to book ahead. Round up your friends soon.'; }, dongRoi: 'Booking ahead has closed.', hetNam: 'The countdown night is over.',
    boxCho: 'Checking how many seats are left, one moment.', boxDong: 'Booking ahead has closed. Door tickets are {tien} each if there are seats left, so message us before you come.',
    cuaHet: 'Seats to book ahead are sold out.', cuaDong: 'Booking ahead has closed.', cuaCon: function (v) { return '<b>' + nhieu(v.n, 'seat') + '</b> left at the door.'; }, cuaH: function (v) { return nhieu(v.n, 'seat') + ' left at the door'; }, cuaP: 'Door tickets are {tien} per person, 1 drink included. Doors open at 20:30 on 31 Dec, 6th floor, 131 Hoàng Cầu, so come a little early.', ctaDiem: 'At the door', ctaDiemTo: function (v) { return nhieu(v.n, 'seat') + ' left at the door'; },
    boxQua: 'The countdown night is over. Thank you for hugging the year goodbye with us. Leave your contact and you will hear about the next one first.',
    sachH: 'Sold out', sachP: 'Every seat is taken, door tickets included. Thank you, neighbors! Message us to ask about last minute seats.', ctaHet: 'Sold out', ctaHetTo: 'Sold out',
    ctaDat: 'Book', ctaDatTo: 'Book ahead · {tien}', ctaCua: 'At the door', ctaCuaTo: 'See door tickets', ctaQua: 'Events', ctaQuaTo: 'See other events',
    loiTen: 'What should we call you?', loiSdt: 'Please check your phone number. For numbers outside Vietnam, add the country code, like +65', loiEmail: 'Please check your email. Your tickets go there',
    loiVe: 'Please pick at least one ticket above.', loiFull: function (v) { return 'We only have ' + nhieu(v.n, 'seat') + ' left. Please adjust your tickets.'; }, loiClosed: 'Online booking has closed. See you at the door.', loiBusy: 'Lots of people are booking right now. Please try again in a few seconds.',
    loiChung: 'Something went wrong. Please try again.', loiMang: 'The connection is shaky. Please try again.', dangGiu: 'Holding your seats…', giuCho: 'Hold my seats & pay by transfer', loiLoad: 'We could not load the latest seat count. You can still book, and we will check the seats when we hold them.', loiCua: 'We could not load the latest seat count.',
    shareText: 'Here is your ticket for New Year’s Eve at Hanoi Neighbors',
    momoNut: 'Pay now with MoMo', momoP: 'Opens the MoMo app with the amount filled in. Your tickets show up as soon as you pay.', momoHoac: 'or pay by bank transfer', momoMo: 'Opening MoMo…', momoChua: 'MoMo has not received the payment. Please try again or use bank transfer.', momoLoi: 'MoMo did not open. Please try again or use bank transfer.',
    veTitle: 'Ticket · Countdown Party 2027 · Hanoi Neighbors', veTim: 'Finding your ticket…', veLink: 'This ticket link is not right. Please open it again from your email or the booking page.', veKhong: 'We cannot find this ticket', veMang: 'The connection is shaky. Please reload the page.',
    veDung: 'Checked in at {gio}', veOk: 'Show this code at the door', veCho: 'This ticket works once your booking is confirmed', veHuyRoi: 'This ticket was cancelled',
    veKhi: 'When', veO: 'Where', veLuu: 'Good to know', veLuuP: 'Each code works once. Save the picture in case the signal is weak.', veMa: 'Ticket', veAnh: 'Save ticket picture', veGui: 'Send to a friend', veLich: 'Add to calendar', veQua: '+ {qua} on us', veFoot: 'A hug through the year · Make yourself at home'
  }
};
/* Chữ từ Google Sheet (tên vé, quà) sang tiếng Anh. Không nhận ra thì giữ nguyên, không đoán. */
window.EV_CHU.dich = {
  label: function (s) { return String(s).replace(/^Vé lẻ/, 'Single ticket').replace(/^Nhóm (\d+)/, 'Group of $1').replace(/khách (\d)/, 'guest $1'); },
  perk: function (s) { return /nachos xá xíu hầm/i.test(s) ? 'Nachos Xá Xíu Hầm (braised char siu nachos)' : s; }
};
})();
