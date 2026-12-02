# SPEC: Quy trình quản lý đơn hàng beVIBE trên Supabase

> **Gửi AI Agent (Antigravity):** Đây là dự án **beVIBE** (repo `phungmai205-cyber/bevibe`), viết bằng **Vite + JavaScript thuần**, không dùng framework. Khi làm, **giữ nguyên giao diện và cấu trúc file hiện có**: `index.html`, `admin.html`, `assets/js/*.js`, `assets/css/*.css`. Không chuyển sang React hay Next.js.
> Làm **từng Phase** theo mục 9. Xong mỗi phase thì dừng lại, báo cáo đã sửa những file nào và cách kiểm tra. Văn bản hiển thị cho người dùng viết tiếng Việt, tên biến viết tiếng Anh.
> File SQL đi kèm: `supabase/migrations/001_order_management.sql`. Chép file này vào repo, đúng đường dẫn trên.

---

## 0. Hiện trạng (agent phải đọc kỹ trước khi sửa)

| Phần | Hiện tại | Vấn đề |
|---|---|---|
| Lưu đơn | `shop.js → sendOrder()` vừa ghi vào **Supabase** (`orders`, dạng bảng phẳng, không lưu chi tiết từng sản phẩm), vừa ghi vào **Google Apps Script/Sheets** (bản đầy đủ) | Dữ liệu nằm ở hai nơi, dễ lệch nhau. Supabase thiếu chi tiết sản phẩm |
| Admin | `admin.js` (khoảng 2.800 dòng), trạng thái gồm `Mới / Đã xác nhận / Đang giao / Hoàn tất / Đã hủy / Hoàn hàng` | Đọc **toàn bộ** bảng `orders` bằng anon key ngay trên trình duyệt |
| Đăng nhập admin | `ADMIN_DEFAULT_PASSWORD` viết cứng trong `order-config.js` (repo đang công khai) + có đường lùi tự cấp token `bevibe_admin_token_default` | **Lỗ hổng nghiêm trọng** |
| Xác nhận đơn | Nhân viên tự gọi hoặc nhắn Zalo cho khách, rồi bấm "Duyệt" | Chưa tự động, khách không tự tra được tình trạng đơn |
| Ánh xạ mã tư vấn viên | Danh sách SĐT ↔ mã `BV` viết cứng trong `mergeSupabaseRows()` | Phải chuyển vào database |

## 1. Mục tiêu

1. **Supabase là nơi lưu dữ liệu chính duy nhất** cho đơn hàng. Google Sheets chỉ giữ lại làm bản sao để báo cáo, hoặc bỏ hẳn (bật tắt bằng cờ `SHEETS_MIRROR`).
2. Quy trình đơn hàng làm theo mô hình Cỏ Mềm:
   - **Khách bấm "Đặt hàng" là đã chốt mua.** Khách KHÔNG phải xác nhận lại. Zalo chỉ dùng để **thông báo** tình trạng đơn cho khách.
   - **Shop duyệt đơn** trong vòng 2 giờ làm việc: kiểm tra tồn kho, địa chỉ, SĐT, đơn trùng. Chỉ liên hệ khách khi có vấn đề.
   - **Đóng gói** trong vòng 24 giờ sau khi xác nhận.
   - **Giao hàng** theo một trong ba cách: nội thành shop tự giao, tỉnh khác gửi hãng vận chuyển (tạo vận đơn bằng tay), giao gấp bằng Grab.
   - **Phí ship cố định**: nội thành 20.000đ, nơi khác 25.000đ.
   - **Hủy và đổi trả** do CSKH xử lý qua Zalo OA.
3. **Bảo mật**:
   - Khách (anon) không được đọc trực tiếp bảng `orders`, chỉ gọi được các hàm RPC.
   - Admin đăng nhập bằng **Supabase Auth**, quyền lấy từ bảng `staff`.

## 2. Trạng thái đơn mới (cột `orders.order_status`)

| Mã | Hiển thị | Ai chuyển | Ghi chú |
|---|---|---|---|
| `cho_xac_nhan` | Chờ shop duyệt | Hệ thống (khi khách đặt) | Gửi ZNS "Đã nhận đơn" (chỉ thông báo, không có nút xác nhận) |
| `khong_lien_lac` | Cần liên hệ khách | CSKH (bấm tay) | Khi đơn có vấn đề: sai địa chỉ/SĐT, hết hàng, nghi đơn ảo. Không tự động hủy |
| `da_xac_nhan` | Đã xác nhận | CSKH bấm "Duyệt" / tự động khi đã nhận tiền chuyển khoản | Tính ngày giao dự kiến |
| `dang_dong_goi` | Đang đóng gói | Kho | Thời hạn 24 giờ |
| `cho_giao` | Chờ giao | Kho | Bắt buộc đã chọn `delivery_method` |
| `shop_dang_giao` | Shop đang giao | Kho / Shipper | Nội thành |
| `da_gui_van_chuyen` | Đã gửi vận chuyển | Kho | Bắt buộc có mã vận đơn |
| `dang_giao_grab` | Đang giao gấp | Kho | Bắt buộc có SĐT tài xế |
| `giao_thanh_cong` | Giao thành công | Shipper / Kho | Giao nội bộ bắt buộc có ảnh. Đơn COD tự chuyển sang "Đã thanh toán" |
| `giao_that_bai` | Giao thất bại | Shipper / Kho / CSKH | Bắt buộc lý do. Thất bại lần 3 thì tự chuyển `dang_hoan` |
| `dang_hoan` / `da_hoan` | Đang hoàn / Đã hoàn | Kho | |
| `da_huy` | Đã hủy | CSKH | Bắt buộc lý do |

- Các cặp chuyển trạng thái hợp lệ nằm trong bảng `status_transitions`. **Chỉ được đổi trạng thái qua RPC `staff_transition()`**, không được PATCH trực tiếp vào bảng.
- Cột `status` cũ **vẫn được đồng bộ tự động** (xem `_apply_transition`). Nhờ vậy các phần báo cáo, phễu khách hàng, mục Khách hàng trong `admin.js` vẫn chạy mà không phải sửa ngay.

## 3. RPC đã có trong file SQL

| Hàm | Ai gọi | Dùng ở đâu |
|---|---|---|
| `place_order(jsonb)` | anon | Thay cho `sendOrderToSupabase()` trong `shop.js` |
| `track_order(code, phone)` | anon | Trang mới `tra-cuu-don.html` |
| `staff_transition(order_id, to, data)` | nhân viên | Mọi nút đổi trạng thái trong admin |
| `mark_paid(order_id)` | admin / cskh | Nút "Đã nhận tiền" (đơn chuyển khoản tự sang trạng thái xác nhận) |

**Payload gửi lên `place_order`:**
```json
{ "requestId": "...", "type": "Đơn mua hàng bán lẻ", "customerType": "b2c", "counselorCode": null,
  "name": "...", "phone": "...", "email": "...", "province": "Hà Nội", "ward": "Cầu Giấy",
  "address": "số nhà, đường", "note": "...", "pay": "cod|bank", "rush": false,
  "items": [{ "id": "drbargo-serum", "name": "Dr.BARGO Serum", "price": 350000, "qty": 1 }] }
```
⚠️ Giá trong `items` đang lấy từ phía trình duyệt. **Phase 4** phải chuyển bảng giá (hiện nằm ở sheet "Bảng giá") sang bảng `products` trên Supabase, rồi sửa `place_order` để **tính lại giá phía server**.

## 4. Thay đổi phía website khách (`index.html`, `shop.js`)

1. **Form thanh toán**:
   - Địa chỉ đổi sang **2 cấp** (Tỉnh/Thành → Phường/Xã), theo cấu trúc hành chính áp dụng từ 01/07/2025. Bỏ ô Quận/Huyện.
   - Phí ship hiển thị theo bảng `delivery_zones`, đọc bằng anon (bảng này đã cho phép đọc công khai).
   - Thêm checkbox "Cần giao gấp (phí Grab khách chịu, shop báo phí qua Zalo)".
2. Trong `sendOrder()`: gọi `supabase.rpc('place_order', payload)`. Mã đơn hiển thị cho khách lấy từ kết quả trả về (`code`). Gửi sang Google Sheets **chỉ khi** `SHEETS_MIRROR = true`.
3. **Trang cảm ơn**: hiện mã đơn, kèm dòng "Đặt hàng thành công! beVIBE sẽ gửi cập nhật tình trạng đơn qua Zalo đến số {SĐT}." Có nút "Tra cứu đơn" và nút "Cần sửa / hủy đơn → nhắn Zalo" (mở `https://zalo.me/0338282112`, kèm sẵn đoạn tin "Tôi muốn sửa/hủy đơn #{code}" để khách sao chép).
4. Trang mới **`tra-cuu-don.html`**:
   - Form nhập mã đơn + SĐT, gọi `track_order`.
   - Hiện thanh tiến trình **Đặt hàng → Xác nhận → Đóng gói → Đang giao → Đã nhận**, mỗi bước có giờ, lấy từ `timeline`.
   - Hiện ngày giao dự kiến, tên + SĐT shipper hoặc mã vận đơn + link tra cứu.
   - Có nút "Yêu cầu hủy / sửa đơn" (mở Zalo).
5. Thêm trang mới vào `vite.config.js`, mục `build.rollupOptions.input`.

## 5. Thay đổi phía admin (`admin.html`, `admin.js`)

1. **Đăng nhập**:
   - Bỏ `ADMIN_DEFAULT_PASSWORD` và đường lùi tự cấp token.
   - Dùng `supabase.auth.signInWithPassword(email, password)`, sau đó đọc bảng `staff` để lấy `role`.
   - Ẩn hoặc hiện menu theo role:

     | Role | Thấy những mục |
     |---|---|
     | `admin` | Tất cả |
     | `cskh` | Đơn hàng, Khách hàng, Khách tiềm năng, Hủy & hoàn |
     | `kho` | Đóng gói, Chia đơn, Theo dõi vận chuyển |
     | `shipper` | Chỉ trang "Đơn của tôi" |
2. **Đọc đơn**: `supabase.from('orders').select('*, order_items(*), order_events(*)')`, có session đăng nhập, RLS tự lọc theo quyền. Xóa `fetchOrdersFromSupabase()` (bản đang dùng anon key).
3. **Nút trạng thái**:
   - Thay `updateOrderInSupabase()` bằng `supabase.rpc('staff_transition', { p_order_id, p_to, p_data })`.
   - Chỉ hiện những nút mà `status_transitions` cho phép với role hiện tại.
   - Nút cần thêm dữ liệu thì mở form nhỏ trước khi gọi:

     | Nút | Form hỏi gì |
     |---|---|
     | Hủy | Lý do |
     | Giao thất bại | Lý do |
     | Gửi vận chuyển | Hãng + mã vận đơn (tự ghép link từ `app_settings.carriers`) |
     | Grab | SĐT tài xế + phí Grab |
4. **Mục "Đơn hàng"**: chia tab theo giai đoạn, mỗi tab hiện số đơn và cảnh báo khi quá hạn:

   | Tab | Trạng thái gồm | Cảnh báo |
   |---|---|---|
   | Chờ duyệt | `cho_xac_nhan`, `khong_lien_lac` | 🟠 khi đơn mới quá 2 giờ làm việc chưa duyệt (`app_settings.review_sla_hours`), tính từ `created_at`. Nút **Duyệt** nhanh trên từng dòng, có chọn nhiều đơn để duyệt hàng loạt |
   | Đóng gói | `da_xac_nhan`, `dang_dong_goi` | 🔴 khi quá 24 giờ kể từ `confirmed_at` |
   | Chờ giao | `cho_giao` | |
   | Đang giao | 3 nhánh giao hàng | 🔴 khi đơn nội thành quá 48 giờ, hoặc đơn gửi hãng quá 7 ngày |
   | Giao thất bại | `giao_that_bai` | |
5. **Màn hình đóng gói (role kho)**:
   - Checklist từng sản phẩm, nhập **số lô + HSD** vào `order_items`.
   - Upload video đóng gói lên Supabase Storage (bucket `packing-videos`).
   - Chọn hình thức giao.
   - In phiếu giao A6 gồm: mã đơn kèm QR, người nhận, SĐT, địa chỉ, **tiền COD cần thu**.
6. **Chia đơn**: chọn nhiều đơn `cho_giao` + giao nội bộ, gán cho shipper (`p_data.shipper_id`).
7. **Trang shipper `shipper.html`** (giao diện điện thoại):
   - Danh sách đơn của mình. Địa chỉ bấm vào mở Google Maps, SĐT bấm vào để gọi.
   - Các nút **[Đã lấy hàng] [Sắp đến] [Giao thành công + chụp ảnh + QR chuyển khoản] [Giao thất bại + lý do]**.
   - Ảnh giao hàng lưu ở bucket `delivery-photos`.
8. **Nút "Đã nhận tiền"** cho đơn chuyển khoản: gọi `mark_paid`.
9. **Mã tư vấn viên**: chuyển danh sách SĐT ↔ mã BV đang viết cứng sang bảng `counselors(phone, code, name)`. Xóa danh sách cứng trong `mergeSupabaseRows()`.

## 6. Gửi Zalo ZNS (Supabase Edge Function)

- Tạo Edge Function `send-notifications`, chạy mỗi phút bằng pg_cron + `net.http_post`, hoặc dùng Supabase Scheduled Functions.
- Mỗi lần chạy:
  1. Lấy các dòng `notifications` có `status = 'cho_gui'` và `attempts < 3`.
  2. Gọi Zalo ZNS API. Template ID map theo `template_key`, cấu hình trong secrets.
  3. Cập nhật `status`, `sent_at`, `error`.
- Biến `ZALO_MODE=mock`: chỉ chuyển `status = 'mock'` và ghi log, không gửi tin thật. Dùng chế độ này cho tới khi OA và mẫu tin được Zalo duyệt.
- Gửi thất bại thì admin hiện cờ đỏ "Gửi Zalo thất bại – cần nhắn tay".
- Danh sách template:

  | template_key | Kèm nút / link |
  |---|---|
  | `DA_NHAN_DON` | Mã đơn, tổng tiền, link tra cứu đơn |
  | `CHO_THANH_TOAN` | Mã VietQR |
  | `DA_XAC_NHAN` | |
  | `DANG_DONG_GOI` | |
  | `SHOP_DANG_GIAO` | Tên + SĐT shipper, số tiền COD |
  | `DA_GUI_VAN_CHUYEN` | Link tra cứu vận đơn |
  | `DANG_GIAO_GRAB` | |
  | `GIAO_THANH_CONG` | Nhắc báo lỗi trong 24 giờ, link đổi trả |
  | `GIAO_THAT_BAI` | Link chọn lại giờ giao |
  | `KHONG_LIEN_LAC` | |
  | `DA_HUY` | |
- Secrets lưu trong Supabase (**không đưa vào code frontend**): `ZALO_APP_ID`, `ZALO_APP_SECRET`, `ZALO_REFRESH_TOKEN`, `ZALO_MODE`, `SITE_URL`.

## 7. Đổi trả (Phase 4)

Tạo bảng `return_requests`, gồm 3 loại:

| Loại | Thời hạn | Bắt buộc | Chính sách |
|---|---|---|---|
| Lỗi / sai / thiếu / vỡ | 24 giờ sau khi giao | Ảnh | Shop gửi bù trong 5 ngày, chịu phí ship |
| Đổi ý | 5 ngày | Hàng chưa dùng, còn nguyên bao bì | Mỗi sản phẩm chỉ đổi 1 lần, khách trả ship hai chiều |
| Kích ứng | | Ảnh hoặc giấy khám | Hoàn tiền trong 5 ngày làm việc |

Form đổi trả là trang `doi-tra.html?code&t`. Admin xử lý ở mục "Hủy & hoàn hàng", thêm tab "Đổi trả".

## 8. Bảo mật – bắt buộc làm ở Phase 1
1. Xóa `ADMIN_DEFAULT_PASSWORD` và đoạn code tự cấp `bevibe_admin_token_default`.
2. Chạy file SQL. Kiểm tra trong Dashboard rằng **mọi policy cũ cho anon đọc bảng `orders` đã bị xóa**.
3. Thử nghiệm: dùng anon key gọi `GET /rest/v1/orders`. Kết quả phải là **mảng rỗng hoặc lỗi**, không được trả về dữ liệu.
4. Tạo tài khoản nhân viên: Dashboard → Authentication → Add user, sau đó thêm một dòng vào bảng `staff` với role tương ứng.
5. Thêm `.env*` vào `.gitignore`. Không commit bất kỳ khóa `service_role` nào.

## 9. Kế hoạch theo Phase

| Phase | Việc | Kiểm tra |
|---|---|---|
| **1. Bảo mật & nền DB** | Chạy SQL, dùng Supabase Auth cho admin, bỏ mật khẩu cứng, cài `@supabase/supabase-js`, tạo `assets/js/supabase-client.js` | Anon không đọc được `orders`. Đăng nhập admin bằng email chạy được |
| **2. Đặt hàng & tra cứu** | Form địa chỉ 2 cấp + phí ship theo vùng, gọi `place_order`, trang cảm ơn mới, `tra-cuu-don.html` | Đặt đơn thì đơn ở `cho_xac_nhan` và có dòng `notifications(DA_NHAN_DON)`. Tra cứu bằng mã đơn + SĐT ra đúng timeline |
| **3. Admin vận hành** | Tab theo giai đoạn, nút gọi `staff_transition`, form đóng gói (lô/HSD/video), chia đơn, `shipper.html`, in phiếu A6, `mark_paid` | Chuyển trạng thái sai thì báo lỗi tiếng Việt. Shipper chỉ thấy đơn của mình |
| **4. Giá server, đổi trả, tư vấn viên** | Bảng `products` + tính lại giá trong `place_order`, `return_requests` + `doi-tra.html`, bảng `counselors` | Sửa giá ở client cũng không đổi được tổng tiền đơn |
| **5. Zalo thật & dọn dẹp** | Edge Function `send-notifications` (bật gửi thật), cảnh báo gửi thất bại, tắt `SHEETS_MIRROR` khi đã ổn định | Tin ZNS thật tới máy khách |

## 10. Lưu ý kỹ thuật
- Nếu cột `orders.id` hiện tại là **uuid** chứ không phải bigint: sửa tất cả `bigint references orders(id)` và tham số `p_order_id bigint` trong file SQL thành `uuid` trước khi chạy.
- Mã đơn dạng `BV{YYMMDD}-{4 số}` (có thể trùng nếu nhiều đơn đặt cùng giây). Khi lượng đơn tăng, chuyển sang dùng `sequence`.
- Mọi lỗi RPC trả về `message` tiếng Việt, hiển thị nguyên văn trong toast của admin.
- Không xóa dữ liệu đơn cũ. Phần map trạng thái cũ sang mới đã có sẵn trong file SQL.
