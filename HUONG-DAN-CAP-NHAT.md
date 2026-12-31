# Hướng dẫn cập nhật website

Dành cho đội Vận hành và Marketing. Không cần biết code. Mỗi thông tin chỉ nằm ở **một chỗ**, sửa chỗ đó là mọi trang đổi theo, cả tiếng Việt lẫn tiếng Anh.

| Muốn đổi | Sửa file |
|---|---|
| Món, giá, thành phần, món gợi ý | `_data/menu.yml` |
| Câu tả vị, lưu ý của món | `_data/ghi_chu_mon.yml` |
| Địa chỉ, giờ, số điện thoại, gửi xe, quy định, ảnh, chuyện từng nhà | `_data/locations.yml` |
| Gợi ý "Hôm nay bạn muốn có một buổi như thế nào?" | `_data/nhu_cau.yml` |
| Chữ trên nút, tiêu đề các phần | `_data/chu.yml` |

## Các bước chung

1. Mở file trên GitHub, bấm hình cây bút.
2. Sửa. Giữ nguyên khoảng trắng đầu dòng và dấu ngoặc kép.
3. Bấm **Commit changes**, chọn **Create a new branch and start a pull request**.
4. Nhờ một người nữa xem lại, rồi bấm **Merge**. Khoảng 2 phút sau web đổi.
5. Mở web xem lại. Lỡ sai thì mở Pull Request đó, bấm **Revert**.

Nếu gõ sai khoảng trắng, web vẫn giữ bản cũ chứ không hỏng. Tab **Actions** trên GitHub sẽ báo đỏ.

## Đổi giá món

Trong `_data/menu.yml`, tìm tên món, sửa số ở dòng `gia:`. Đơn vị là nghìn đồng, `65` nghĩa là 65K.

- Món có ở nhiều nhà thì sửa ở từng nhà.
- Menu giấy Big Hug có nhóm `do-an-tren-to-gap` ghi giá lần thứ hai. Món nằm trong nhóm đó thì sửa cả hai chỗ.
- Quyển đồ ăn Big Hug là ảnh chụp trang in, nên phải nhờ thiết kế xuất lại ảnh trong `assets/menu/do-an/`.

## Thêm một món

Chép một món có sẵn trong đúng nhà, đúng nhóm, rồi sửa:

```yaml
      - ten: "Tên món"
        id: ten-mon
        gia: 65
        ta: "Coffee, milk, coconut"
```

- `id` viết thường, không dấu, nối bằng gạch ngang. Mỗi nhà không có hai món trùng `id`. Món đã có ở nhà khác thì dùng lại đúng `id` đó.
- Đã đặt `id` thì đừng đổi. Link khách gửi nhau và món khách đã lưu đều trỏ vào `id`.
- Món khác loại với cả nhóm thì thêm `loai: [...]`. Danh sách nhãn ghi ở đầu file.
- Nhãn `khong-caffeine` và `khong-sua` chỉ gắn khi quầy hoặc bếp đã xác nhận. Đây là chuyện sức khoẻ của khách, đừng đoán.
- Thành phần tiếng Anh chưa có trong `_data/nguyen_lieu.yml` thì thêm một dòng, để khách gõ tiếng Việt vẫn tìm ra.

## Tạm ẩn một món

Thêm dòng `an: true` vào món đó. Món biến khỏi menu, ô tìm và phần gợi ý. Khách đã lưu món sẽ thấy "Tạm không còn trong menu". Có lại thì xoá dòng đó.

Nên ẩn thay vì xoá, vì xoá hẳn thì trong danh sách của khách món chỉ còn là "Một món cũ".

## Đổi món gợi ý

Món gợi ý có sticker trái tim đỏ cạnh tên trong menu, chạm vào món thì hiện chữ "Hàng xóm hay gọi". Chữ này nằm ở `hay_goi` trong `_data/chu.yml`, hình ở `assets/menu/hay-goi.svg`. Trong `_data/menu.yml`, ở đầu mỗi nhà có dòng `hay_goi:`, thay `id` món ở đó, nhiều nhất 7 món. Năm món ở "Trên bàn nhà này" của trang từng nhà là dòng `tren_ban:` ngay phía trên.

Chọn theo file "HNB Dashboard Doanh Số", tab "Mặt hàng", trong khoảng bốn tuần gần nhất: mỗi loại (cà phê, trà, matcha, chocolate, món ăn, bánh) lấy món bán nhiều nhất của nhà đó. Nên xem lại mỗi tháng hoặc khi đổi menu. Repo này ai cũng đọc được, nên chỉ ghi `id` món, đừng ghi số bán hay doanh thu.

## Duyệt câu tả vị

Trong `_data/ghi_chu_mon.yml`, mỗi món có `duyet: false`. Đội sản phẩm nếm, sửa câu nếu cần, rồi đổi thành `duyet: true`. Muốn web chỉ hiện câu đã duyệt thì đổi `hien_ban_nhap: true` ở đầu file thành `false`.

## Đổi hình

- **Ảnh không gian:** xuất ảnh dọc tỉ lệ 4:5, 800 x 1000, đuôi `.webp`, dưới 130 KB. Tải vào `assets/home/nha/`. Trong `_data/locations.yml`, thêm hoặc sửa một dòng ở `photos:` của nhà đó, viết chú thích `vi` và `en`.
- **Ảnh lớn đầu trang nhà:** dòng `anh_bia:`, ghi tên file (không có đuôi) của một ảnh đang có trong `photos:`.
- **Ảnh món:** ảnh vuông, đuôi `.webp`, tải vào `assets/menu/mon/`, rồi ghi `anh: ten-file` ở món đó trong `_data/menu.yml`.
- **Ảnh đầu trang chủ:** thay cả ba file `ngo.jpg`, `ngo-1000.webp`, `ngo-720.webp` trong `assets/home/`. Chữ nằm đè lên ảnh này, nên thay xong phải nhìn lại trên điện thoại xem chữ còn dễ đọc không.
- **Ảnh hiện khi gửi link một căn nhà:** `assets/home/og/`, cỡ 1200 x 630.
- **Ảnh hiện khi gửi link trang Sự kiện:** `assets/home/og/su-kien.jpg` (tiếng Việt) và `su-kien-en.jpg` (tiếng Anh). Là ảnh chung của Nhà, không gắn với đêm nào nên không cần đổi sau mỗi sự kiện. Đổi ảnh thì đặt tên file mới rồi sửa dòng `image:` ở `events/index.html` và `en/events/index.html`, vì Messenger, Zalo nhớ ảnh cũ theo tên.

Chỉ dùng ảnh thật của Nhà.

## Đổi giờ mở cửa

1. `_data/locations.yml`: `mo_cua` và `dong_cua` của từng nhà. Nửa đêm viết là `"0:00"`. Trang từng nhà và dữ liệu cho Google đổi theo.
2. `_data/chu.yml`: tìm chữ `gio:` (có ở phần `vi` và phần `en`). Đây là câu giờ chung ở trang chủ và chân trang.
3. `index.html` và `en/index.html`: dòng `description` có nhắc giờ, để Google hiện đúng.
4. Nhớ đổi cả Google Maps, Facebook, Instagram và "Bảng trả lời chuẩn online".

## Đổi quy định, chỗ gửi xe

Trong `_data/locations.yml`, ở đúng nhà:

- `parking_bike`, `parking_car`: gửi xe máy, ô tô.
- `can_biet`: đặt bàn, chụp ảnh, đường lên nhà. Mỗi ý gồm `h` (tiêu đề) và `p` (nội dung).
- Sửa xong bản tiếng Việt thì kéo xuống phần `en:` của nhà đó, sửa cả bản tiếng Anh.

"Bảng trả lời chuẩn online" trên Drive là bản gốc. Hai nơi phải khớp nhau, vì khách đọc web rồi nhắn hỏi lại.

## Link dùng cho bài đăng, mã QR

| Dẫn khách tới | Link |
|---|---|
| Trang một căn nhà | `/houses/warm-hands/`, `/houses/big-hug/`, `/houses/sincerely/` |
| Menu một căn nhà | `/menu/#tt`, `/menu/#nt`, `/menu/#hc` |
| Một món | Mở món trên web, bấm **Gửi cho bạn**, dán ra là có link |
| Viết thư, tem đã dán sẵn | `/thu/?house=tt`, `/thu/?house=nt`, `/thu/?house=hc` |

Bản tiếng Anh thêm `/en` ở đầu, riêng trang thư là `/en/letter/`. Mã QR cũ dạng `/thu/?nha=warm-hands` vẫn dùng được.

## Đừng tự sửa

- Thư mục `events/`: trang đặt vé đang chạy.
- `ma` và `id` của các căn nhà, `id` của món và của nhóm món.
- Câu hỏi trong Google Form "Thư gửi Nhà (website)".
- Repo này ai cũng xem được. Không ghi mật khẩu, thông tin khách, công thức món vào đây.
