# hanoineighbors.com

Website của Hanoi Neighbors. Chạy trên **GitHub Pages**: mỗi khi nhánh `main` thay đổi, GitHub tự build site bằng **Jekyll** (khoảng 1–2 phút) rồi đưa lên hanoineighbors.com. Không cần cài đặt hay server gì thêm.

> Đổi giá, thêm món, đổi giờ, đổi ảnh: xem [HUONG-DAN-CAP-NHAT.md](HUONG-DAN-CAP-NHAT.md).

## Sơ đồ site

```
/                       Trang chủ: giới thiệu, chọn căn nhà theo dịp, sự kiện, ba căn nhà
├── /houses/<nhà>/      Trang riêng: warm-hands, big-hug, sincerely
├── /menu/              Menu ba căn nhà. #nt là Big Hug, #nt/hot-chick-burger là một món
├── /thu/               Viết thư cho Nhà. ?house=tt|nt|hc dán sẵn tem
├── /en/…               Bản tiếng Anh của các trang trên (trang thư là /en/letter/)
├── /events/            Danh sách sự kiện: "Sắp diễn ra" và "Đã diễn ra"
│   ├── /events/dragbrunch/             Trang đặt chỗ Dập Dìu Drag Brunch (trang riêng)
│   ├── /events/jazzbenxom2026/         Jazz Bên Xóm 24.12.2026 (trang riêng)
│   └── /events/backtowonderlands2026/  Halloween 2026 (trang riêng)
├── /tuyendung/         Tuyển dụng và form ứng tuyển
└── /404.html           Trang báo không tìm thấy
```

Luồng điều hướng: menu trên cùng (Sự kiện · Cơ sở · Tuyển dụng) và chân trang giống nhau ở mọi trang chính. Trang event riêng có link quay về `/events/` và trang chủ.

## Cấu trúc thư mục

```
_config.yml           Cấu hình chung: tên site, mô tả, ảnh chia sẻ, link mạng xã hội
_data/
  navigation.yml      Menu trên cùng và chân trang
  locations.yml       Các cơ sở: địa chỉ, giờ, gửi xe, quy định, ảnh, chuyện từng nhà
  menu.yml            Món, giá, nhãn lọc, món gợi ý
  ghi_chu_mon.yml     Câu tả vị, lưu ý của món (chờ đội sản phẩm duyệt)
  nguyen_lieu.yml     Từ điển nguyên liệu Anh Việt cho ô tìm món
  nhu_cau.yml         Dịp ghé và căn nhà gợi ý
  chu.yml             Chữ giao diện hai thứ tiếng
  events.yml          Danh sách sự kiện, dùng cho trang chủ và /events/
_layouts/default.html Khung chung của mọi trang chính
_includes/            Các mảnh dùng lại: head, header, footer, thẻ sự kiện…
assets/css/site.css   Giao diện dùng chung (màu, chữ, menu, nút, thẻ sự kiện, chân trang)
assets/css/<trang>.css  Giao diện riêng từng trang (home, events, tuyendung)
assets/js/site.js     Hiệu ứng, đổi tiếng Việt/Anh mà vẫn ở đúng chỗ đang xem
assets/js/su-kien.js  Thẻ sự kiện: tự đổi nhãn và nút theo giờ Hà Nội và số chỗ thật
assets/js/dat-ve.js   Tính tiền, gợi ý vé nhóm, trạng thái sự kiện (hàm dùng chung, không có giá nào ghi sẵn)
assets/js/nho.js      Căn nhà quen và món đã lưu, chỉ nằm trên máy khách (localStorage hnb_nho)
assets/js/hop.js      Hộp thoại đóng được bằng nút Back
assets/js/menu.js, tim-mon.js   Trang menu; tìm, lọc, xem kỹ, lưu món
assets/js/chon-dip.js, trang-nha.js, thiep.js   Chọn dịp, trang từng nhà, tấm thiệp rủ bạn
assets/js/thu.js, thu/backend/   Trang thư; người nhận thư có xác nhận (cách bật ghi ở đầu Code.gs)
assets/js/ngon-ngu.js   Đổi tiếng tại chỗ trên trang đặt vé
assets/js/don-ve.js     Tờ thanh toán và bốn trạng thái đơn
assets/js/tim-ve.js     "Tìm lại vé của mình" qua email
assets/js/nguon.js      Đoán khách tới từ đâu, ghi vào cột "Nguồn khách" của đơn (Countdown)
assets/js/do-luong.js   Google Analytics, Meta Pixel (chỉ chạy khi khách đồng ý)
test/                   Bài kiểm tra tự động, không lên web
assets/js/tuyendung.js  Dữ liệu vị trí và form tuyển dụng
images/               Ảnh dùng chung
events/<slug>/        Trang riêng của từng sự kiện (tự mang giao diện của mình)
event/                Chuyển hướng link cũ /event → /events/dragbrunch/
jazzbenxom2026/       Link ngắn, chuyển hướng → /events/jazzbenxom2026/
countdown2027/        Link ngắn, chuyển hướng → /events/countdown2027/
```

File **có** phần `---` ở đầu (front matter) sẽ được Jekyll ghép vào khung chung. File **không có** phần đó (như các trang trong `events/<slug>/`) được giữ nguyên, không bị đụng tới.

## Việc thường làm

### Thêm một sự kiện

1. Làm trang riêng của sự kiện trong thư mục `events/<ten-su-kien>/` (vd `events/noel2026/index.html`). Trang này tự do thiết kế. Nên có link quay về `/events/`.
2. Mở `_data/events.yml`, chép một mục có sẵn, sửa nội dung rồi đặt lên **đầu** danh sách:
   - `kind: one-off` cho sự kiện một đêm. **Bắt buộc** có `end` (giờ kết thúc, ghi kèm `+07:00`).
   - `kind: series` cho loại đặt chỗ theo buổi.
3. Có mở bán và đóng bán thì ghi thêm `open`, `close`. Trang bán vé bằng Apps Script thì thêm mục `dat_ve` để thẻ tự báo số chỗ còn. Ý nghĩa từng mục ghi ở đầu file `events.yml`.
4. Lưu lại. Trang chủ và `/events/` tự hiện sự kiện mới và tự đổi nút: *Nhắc mình khi mở bán → Đặt vé → Còn n chỗ tại điểm → Hết vé → Xem lại sự kiện*. Không cần sửa gì khi qua ngày hay khi hết vé.

### Còn vé hay hết vé: web tự đổi theo Google Sheet

**Không ghi cứng số chỗ còn lại hay chữ "hết vé" vào web.** Số chỗ lấy từ Google Sheet của đêm đó (Apps Script, `action=stats`), nên bán thêm, bán hết hay có người huỷ thì trang chủ, trang Sự kiện, trang nhà và trang vé tự đổi, cả hai thứ tiếng. Test `chu.test.js` báo lỗi nếu lỡ ghi cứng.

- Quy tắc chung cho mọi đêm: `HNB.eventState` trong `assets/js/dat-ve.js`. Các tình trạng: `soon`, `open`, `low`, `door` (hết đặt trước, còn chỗ tại điểm), `full` (hết sạch), `closed`, `past`.
- Thẻ sự kiện: `assets/js/su-kien.js` lo hết, chỉ cần mục `dat_ve` và `tai_cua` trong `events.yml`.
- Trang vé: viết sẵn mỗi tình trạng một câu ngay trong HTML, ví dụ `<p data-khi="door" hidden>Còn <b data-so="door"></b> chỗ tại điểm</p>`, rồi gọi `HNB.theoVe(tình trạng, các số)` mỗi khi có số mới. Xem mẫu ở `events/countdown2027/`.
- Muốn đổi số chỗ, giá, giờ đóng đặt trước: sửa tab *Cấu hình* trong Google Sheet, khoảng một phút sau web đổi theo.
- Vé bán tay ngoài hệ thống thì web không biết. Nhập vào tab *Bán vé* của trang check-in, khách vừa có mã QR vừa được trừ chỗ.

### Trang chỉ dùng cho một đêm: tự hết hạn

Màn hình trình chiếu, trang trò chơi, trang cho đội trong đêm: tính sẵn việc hết hạn ngay từ lúc làm, để không phải sửa web thêm một lần chỉ để gỡ.

- Trang phải có front matter (`layout: null`, `sitemap: false`). Dán đoạn này ngay sau `<head>`, đổi `countdown2027` thành `slug` của đêm đó. Giờ kết thúc lấy từ `end` trong `events.yml`, không ghi lại lần nữa:
  ```
  {% assign dem = site.data.events | where: "slug", "countdown2027" | first %}
  <script>if (Date.now() > Date.parse("{{ dem.end | date_to_xmlschema }}") + 6 * 36e5) location.replace("/events/");</script>
  ```
- Quá giờ kết thúc 6 tiếng, ai mở link sẽ sang trang Sự kiện. Trang chỉ xem giờ lúc mở, nên màn hình đang chiếu không bao giờ tự tắt giữa chừng.
- Câu chữ trên trang vé cũng vậy: câu nào chỉ đúng khi còn bán thì gắn `data-khi` không có `past`.

### Trang đặt vé hai thứ tiếng

Chép thư mục `events/countdown2027/` làm mẫu. Tiếng Việt nằm ngay trong `index.html`, chỗ nào cần dịch thì gắn `data-i18n="khoá"`. Bản tiếng Anh và các câu do JavaScript hiện nằm trong `js/chu.js`. Link bản tiếng Anh là `?lang=en`. Chạy `node test/chu.test.js` để biết còn thiếu câu nào.

### Thêm hoặc sửa cơ sở

Sửa `_data/locations.yml`. Trang chủ, chân trang và thẻ sự kiện tự cập nhật.

> Form tuyển dụng (`tuyendung/index.html`) có danh sách cơ sở riêng, **phải viết y hệt** lựa chọn trong Google Form. Khi đổi tên cơ sở, sửa cả hai chỗ.

### Thêm một trang mới (vd Menu, Về chúng mình)

1. Tạo `menu/index.html` với phần đầu:
   ```
   ---
   title: Menu
   description: Một câu mô tả ngắn, hiện trên Google và khi chia sẻ link.
   css: [events]
   ---
   <div class="page-hero"><div class="wrap"><h1>Menu</h1></div></div>
   … nội dung …
   ```
   (`css: [events]` dùng lại phần đầu tối giản của trang sự kiện. Muốn giao diện riêng thì tạo `assets/css/menu.css` và ghi `css: [menu]`.)
2. Muốn hiện trên menu: thêm một dòng vào `_data/navigation.yml`.

### Thêm link mạng xã hội

Điền link vào mục `social:` trong `_config.yml`. Chân trang tự hiện.

## Mở rộng sang site khác

Có hai cách, tuỳ mức độ tách biệt:

| Cách | Địa chỉ | Khi nào dùng |
|---|---|---|
| Thư mục trong repo này | `hanoineighbors.com/<ten>/` | Nội dung thuộc thương hiệu chính: trang event, menu, landing page cho từng cơ sở |
| Repo riêng + tên miền con | `<ten>.hanoineighbors.com` | Công cụ hoặc ứng dụng độc lập, có nhịp cập nhật riêng (vd repo `vj`) |

Với repo riêng: bật GitHub Pages cho repo đó, thêm file `CNAME` chứa `<ten>.hanoineighbors.com`, rồi tạo bản ghi DNS `CNAME <ten> → hanoineighbors-dev.github.io` ở nơi quản lý tên miền.

> Lưu ý: repo riêng **không** tự hiện ở `hanoineighbors.com/<ten-repo>/`, vì tên miền chính đang gắn với repo này. Ví dụ `vj` hiện chỉ chạy ở `hanoineighbors-dev.github.io/vj/`.

## Quy trình cập nhật

1. Không sửa thẳng trên `main`. Tạo nhánh mới (trên web: khi commit chọn *Create a new branch… and start a pull request*).
2. Mở Pull Request, xem lại thay đổi, rồi **Merge**.
3. Sau 1–2 phút, kiểm tra trên hanoineighbors.com. Tab *Actions* trên GitHub cho biết lần build có thành công không. Nếu build lỗi, site giữ nguyên bản cũ, không bị hỏng.
4. Merge xong thì xoá nhánh đó (nút *Delete branch* trên trang Pull Request).

## Xem thử trên máy (tuỳ chọn)

Cần Ruby và Jekyll 3.10 (cùng phiên bản GitHub Pages dùng):

```
jekyll serve
```

rồi mở http://localhost:4000.

## Kiểm tra trước khi merge

Các bài test chạy trên Google Sheet giả lập và chặn mọi kết nối ra ngoài, nên không tạo đơn thật, không gửi email. Cần Node 18 trở lên, phần `e2e` cần thêm Playwright (`npm i -g playwright`).

```
node test/dat-ve.test.js && node test/chu.test.js && node test/backend.test.js && node test/thu.test.js && node test/vietqr.test.js
node events/countdown2027/backend/test/test.js && node events/jazzbenxom2026/backend/test/test.js

jekyll build --config _config.yml,test/ngay.yml -d /tmp/hnb-site
node test/du-lieu.test.js
for t in ngon-ngu su-kien dat-ve don do-luong kham-pha man-hinh quet-ve nguon het-ve ban-ve drag-brunch; do node test/e2e/$t.test.js; done
```

Bài `e2e` chạy như đang là sáng 23/12/2026 (xem `NGAY` trong `test/e2e/may.js`), nên không hỏng khi sự kiện đã qua.
