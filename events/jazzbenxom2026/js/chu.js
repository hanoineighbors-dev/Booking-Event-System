/* Chữ của trang Jazz Bên Xóm.
   trang: bản tiếng Anh của index.html, khoá nằm ở data-i18n / data-i18n-attr. Bản tiếng Việt viết thẳng trong HTML.
   vi, en: câu do JavaScript hiện ra (HNB.t). Hai bên phải đủ khoá như nhau: node test/chu.test.js
   Giá, số chỗ, giờ giữ trong ngoặc {…} lấy từ Google Sheet. */
(function () {
'use strict';
function nhieu(n, mot, so) { return n + ' ' + (n === 1 ? mot : so || mot + 's'); } // 1 seat, 2 seats
window.EV_SLUG = 'jazzbenxom2026'; // mã sự kiện, trùng với _data/events.yml
window.EV_CHU = {
  trang: {
    title: 'Jazz Bên Xóm · 24 Dec 2026 · Hanoi Neighbors', linkNha: '/en/', linkSk: '/en/events/', suKien: 'Events',
    ruyBang: 'A warm Christmas Eve<br>with a live band and mulled wine',
    choDu: '60 SEATS', gomLy: 'Small tasting glass included', veVao: 'ENTRY', tu: 'from <b>20:30</b>', toi: 'to <b>22:00</b>', tang: '6TH FL, 131 HOÀNG CẦU', thu: 'Thursday', heroGio: 'Thursday, 24 Dec 2026, 20:30 to 22:00',
    kvnote: '“Jazz Bên Xóm” means jazz next door, the way neighbors would play it.',
    hVe: 'Save a seat next door',
    lead: '<b>Entry is 100,000 VND</b> and includes 1 small tasting glass of wine. Other drinks are not included, so please order something once you are up here.',
    tuoi: '<b>18 and over.</b> There is mulled wine tonight, so this one is for neighbors aged 18 and up.',
    timVe: 'Already booked? Find my tickets', nhanXom: 'Message us',
    mayNguoi: 'How many of you?', motNguoi: 'per person, 1 small tasting glass included', vang: 'Pre-order mulled wine', motLy: 'per full glass, not part of the ticket',
    botNguoi: 'One person less', themNguoi: 'One more person', botLy: 'One glass less', themLy: 'One more glass',
    ten: 'Full name', sdt: 'Phone number (any country, with the country code)', email: 'Email (we send your tickets here)', loiNhan: 'A note for us (optional)', tong: 'Total',
    fine: 'We hold your seats for <span id="holdH">3</span> hours while you make the transfer. After that they go back to other neighbors.',
    truocKhi: 'Before you come up',
    q1: 'What does the 100,000 VND ticket include?', a1: 'A seat for the music and 1 small tasting glass of wine. Other drinks are not included, so please order something once you are up here.',
    q2: 'How is the pre-ordered mulled wine different from the tasting glass?', a2: 'The tasting glass is small and comes with every ticket. A pre-ordered glass is a full one, paid for separately, and it is listed on your QR ticket. Show your ticket at the door and we know how many full glasses to bring.',
    q3: 'I have paid. Where is my ticket?', a3: 'We check our account and confirm your booking. Your QR tickets then show up on this page and in your email. You can come back here any time to see your booking.',
    q4: 'Can I book for a whole group?', a4: 'Yes. Everyone gets their own QR code, so just send each person their ticket link.',
    q5: 'I cannot make it. Can I pass my ticket on?', a5: 'Of course. Send the ticket link to whoever is coming instead. Message us if you need a hand.',
    q6: 'How do I get home after the wine?', a6: 'If you drink, please do not drive. Book a ride, or ask a sober neighbor to take you.',
    q7: 'I lost my ticket email', a7: 'Tap <button type="button" class="dv-find" data-tim-ve>Find my tickets</button> and enter the email you booked with. If you booked on this device, your booking shows up right there.',
    q8: 'I paid, but my booking says the hold has ended', a8: 'Please do not pay again. Message us with your booking code and we will match your transfer.',
    q9: 'Can I pay without a Vietnamese bank account?', a9: 'We take payment by Vietnamese bank transfer. If you do not have an account here, message us before you book and we will help you find a way.',
    slogan: 'Make yourself at home.', suKienKhac: 'Other events'
  },
  vi: {
    khiNao: 'Thứ Năm 24.12.2026 · 20:30 tới 22:00', oDau: 'Sincerely, Hanoi Neighbors · Tầng 6, 131 Hoàng Cầu, Hà Nội', banThu: 'BẢN XEM TRƯỚC · dữ liệu giả',
    daGiu: 'chỗ đã giữ', kin: 'Đã kín chỗ', con: 'Còn {n} chỗ', veVao: '{n} vé vào cửa', kemNem: 'đã gồm {n} ly nhỏ nếm thử', lyDay: '{n} ly vang nóng đầy, đặt trước',
    boxCho: 'Trang đặt vé sắp mở. Trong lúc chờ, bạn nhắn cho Xóm để giữ chỗ nhé.', boxKin: 'Nhà đã kín chỗ cho đêm nhạc này rồi. Bạn nhắn cho Xóm để hỏi chỗ trống phút cuối nhé.', boxDong: 'Đặt trước đã đóng rồi. Bạn nhắn cho Xóm để hỏi chỗ còn lại nhé.', boxQua: 'Đêm nhạc đã qua. Cảm ơn hàng xóm đã ghé. Có đêm mới, chúng mình báo bạn trước nhé.',
    ctaDat: 'Đặt vé', ctaDatTo: 'Giữ chỗ bên xóm', ctaKin: 'Hỏi chỗ', ctaKinTo: 'Hỏi chỗ phút cuối', ctaQua: 'Sự kiện khác', ctaQuaTo: 'Xem sự kiện khác',
    loiTen: 'Cho chúng mình biết tên bạn nhé', loiSdt: 'Số điện thoại chưa đúng. Số nước ngoài thì bạn ghi kèm mã quốc gia, ví dụ +65', loiEmail: 'Email chưa đúng, vé sẽ gửi về đây',
    loiFull: 'Nhà chỉ còn {n} chỗ. Bạn chỉnh lại số lượng giúp nhé.', loiClosed: 'Đặt trước đã đóng rồi. Bạn nhắn cho Xóm nhé.', loiBusy: 'Đang đông người đặt, bạn thử lại sau vài giây nhé.', loiChung: 'Có gì đó chưa ổn, bạn thử lại giúp nhé.', loiMang: 'Mạng chập chờn, bạn thử lại giúp nhé.',
    dangGiu: 'Đang giữ chỗ…', giuCho: 'Giữ chỗ và chuyển khoản', cho: '{n} chỗ', ly: ', {n} ly vang đầy', ve: 'Vé {n}', kemLy: 'kèm {n} ly vang đầy', shareText: 'Vé đêm jazz 24.12 ở Hanoi Neighbors của bạn đây',
    veTitle: 'Vé · Jazz Bên Xóm · Hanoi Neighbors', veTim: 'Đang tìm vé của bạn…', veLink: 'Đường link vé chưa đúng. Bạn mở lại từ email hoặc trang đặt vé giúp nhé.', veKhong: 'Không tìm thấy vé', veMang: 'Mạng chập chờn, bạn tải lại trang giúp nhé.',
    veGom: 'Gồm 1 ly vang nhỏ nếm thử', veLy: 'Đã đặt trước {n} ly vang nóng đầy', veAnhLy: 'Gồm 1 ly nếm thử + {n} ly vang nóng đầy', veOk: 'Đưa mã này cho hàng xóm ở cửa', veDung: 'Vé đã vào cửa lúc {gio}', veHuyRoi: 'Vé đã bị huỷ', veAnh: 'Lưu ảnh vé', veGui: 'Gửi vé cho người đi cùng', veLich: 'Lưu vào lịch'
  },
  en: {
    khiNao: 'Thursday, 24 Dec 2026 · 20:30 to 22:00', oDau: 'Sincerely, Hanoi Neighbors · 6th floor, 131 Hoàng Cầu, Hanoi', banThu: 'PREVIEW · sample data',
    daGiu: 'seats taken', kin: 'Full', con: function (v) { return nhieu(v.n, 'seat') + ' left'; }, veVao: function (v) { return nhieu(v.n, 'entry ticket'); }, kemNem: function (v) { return nhieu(v.n, 'small tasting glass', 'small tasting glasses') + ' included'; }, lyDay: function (v) { return nhieu(v.n, 'full glass', 'full glasses') + ' of mulled wine, pre-ordered'; },
    boxCho: 'Booking opens soon. Until then, message us to save a seat.', boxKin: 'This night is full. Message us to ask about last minute seats.', boxDong: 'Booking ahead has closed. Message us to ask about the seats left.', boxQua: 'The music has ended. Thank you for coming by, neighbor. Leave your contact and you will hear about the next night first.',
    ctaDat: 'Book', ctaDatTo: 'Save a seat', ctaKin: 'Ask us', ctaKinTo: 'Ask about last minute seats', ctaQua: 'Other events', ctaQuaTo: 'See other events',
    loiTen: 'What should we call you?', loiSdt: 'Please check your phone number. For numbers outside Vietnam, add the country code, like +65', loiEmail: 'Please check your email. Your tickets go there',
    loiFull: function (v) { return 'We only have ' + nhieu(v.n, 'seat') + ' left. Please adjust your booking.'; }, loiClosed: 'Booking ahead has closed. Please message us.', loiBusy: 'Lots of people are booking right now. Please try again in a few seconds.', loiChung: 'Something went wrong. Please try again.', loiMang: 'The connection is shaky. Please try again.',
    dangGiu: 'Holding your seats…', giuCho: 'Hold my seats and pay', cho: function (v) { return nhieu(v.n, 'seat'); }, ly: function (v) { return ', ' + nhieu(v.n, 'full glass', 'full glasses') + ' of wine'; }, ve: 'Ticket {n}', kemLy: function (v) { return 'with ' + nhieu(v.n, 'full glass', 'full glasses') + ' of wine'; }, shareText: 'Here is your ticket for jazz night at Hanoi Neighbors, 24 Dec',
    veTitle: 'Ticket · Jazz Bên Xóm · Hanoi Neighbors', veTim: 'Finding your ticket…', veLink: 'This ticket link is not right. Please open it again from your email or the booking page.', veKhong: 'We cannot find this ticket', veMang: 'The connection is shaky. Please reload the page.',
    veGom: '1 small tasting glass of wine included', veLy: function (v) { return nhieu(v.n, 'full glass', 'full glasses') + ' of mulled wine pre-ordered'; }, veAnhLy: function (v) { return '1 tasting glass + ' + nhieu(v.n, 'full glass', 'full glasses') + ' of mulled wine'; }, veOk: 'Show this code at the door', veDung: 'Checked in at {gio}', veHuyRoi: 'This ticket was cancelled', veAnh: 'Save ticket picture', veGui: 'Send to a friend', veLich: 'Add to calendar'
  }
};
})();
