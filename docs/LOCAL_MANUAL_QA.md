# Hướng dẫn thử website trên máy

**Bản Admin/carousel mới đang chạy:** http://127.0.0.1:5191 (API 54331). Mở URL trực tiếp; không chạy thêm một tiến trình trên cùng cặp cổng. Nếu phiên đã dừng, từ `main` chạy `npm.cmd run dev:qa -- --port=5191 --api-port=54331`. Các phiên 5190/54330 trước đó được giữ nguyên để không mất dữ liệu RAM bạn đang thử.

## Kiểm tra Admin mới và carousel

1. Đăng nhập `admin@local.invalid`, mật khẩu `Local-QA-123456`. Kiểm tra menu và dropdown chỉ có 5 mục quản trị: Hồ sơ CLB, Sự kiện, Tin tức, Người dùng, Công bố thành viên.
2. Vào **Sự kiện → Carousel sự kiện nổi bật**: chọn tối đa 5 sự kiện, dùng ↑/↓ đổi thứ tự, bỏ chọn, bấm **Lưu carousel**. Ảnh/tiêu đề được chỉnh trong **Thông tin** của sự kiện. Thử lưu 0, 1 và 5 mục; thử sự kiện riêng tư/nháp không được đưa vào carousel.
3. Mở trang chủ và `/su-kien`, thử nút chuyển/chọn slide và phím mũi tên khi focus vào carousel; tải lại để kiểm tra thứ tự được giữ trong cùng phiên QA.
4. Trong từng thẻ sự kiện, vào **Biểu mẫu**, **Người tham gia**, **Câu trả lời đăng ký**. Diễn đàn có lối **Hồ sơ nghiên cứu** để đọc dữ liệu cũ; không có mục Diễn đàn riêng trên dropdown chính.
5. Vào **Tin tức**: bài mới và bài đã viết trước đây cùng một danh sách. Mở sửa/tải tệp/công bố/gỡ và kiểm tra `/tin-tuc` chỉ chứa tin bài; `/su-kien` chứa chương trình/sự kiện.

QA dùng dữ liệu giả trong bộ nhớ. Các tài khoản mẫu và lưu ý về việc dừng/restart được mô tả bên dưới; không dùng tài khoản thật để thử.

Từ thư mục `main`, chạy `npm.cmd run dev:qa`, giữ terminal mở và truy cập **http://127.0.0.1:5187**.

Nếu đã có phiên dùng các cổng này, mở trực tiếp URL của phiên đó; hoặc chạy cặp cổng riêng: `npm.cmd run dev:qa -- --port=5190 --api-port=54330`, rồi vào `http://127.0.0.1:5190`. Không chạy hai lần trên cùng cặp cổng. Đợt tích hợp TRK95 dùng cặp cổng riêng này để giữ dữ liệu RAM của phiên cũ.

## Thử Tin tức – Sự kiện và form mới

1. Mở `/#/su-kien`: tìm kiếm + Áp dụng, loại/chủ đề/khoảng ngày, sắp xếp, phân trang, xóa bộ lọc.
2. Admin vào **Sự kiện**: tạo bản nháp (có mẫu Diễn đàn 2026), lưu, thêm câu hỏi hoặc **Dùng mẫu đăng ký tham gia**, đặt thời hạn và mở biểu mẫu. Cả thời gian form và thời gian đăng ký chỗ phải đang mở.

   Riêng Diễn đàn: mẫu mới dùng đầy đủ thông tin theo Thể lệ; form đã có câu hỏi dùng **Bổ sung trường theo Thể lệ Diễn đàn** rồi lưu. Các câu hỏi cũ giữ nguyên, chỉ thêm trường còn thiếu. Kiểm tra ngành/năm học/CLB, người trình bày, ảnh chân dung/thẻ sinh viên, tóm tắt IEEE, xác nhận giảng viên, câu hỏi Hội đồng và cam kết trên cùng một khối form.
3. Công bố, thử **Ghim sự kiện** và **Làm nổi bật** độc lập; kiểm tra danh sách/trang chủ rồi bỏ ghim/nổi bật.
4. Người dùng vào chi tiết → **Điền form đăng ký**, gửi, xem xác nhận chỗ; dùng tài khoản thứ hai thử danh sách chờ và hủy để chuyển lượt.
5. Admin vào **Biểu mẫu sự kiện** xem câu trả lời và xuất CSV/ZIP. ZIP phản biện chỉ chứa tệp được đánh dấu ẩn danh; đổi tên tệp không xóa tên tác giả bên trong PDF.
6. Admin vào **Tin tức** thử bài/ảnh/tài liệu/công bố/gỡ/nổi bật; **Bài viết cũ** giữ trình soạn và dữ liệu trước đó.
7. Người dùng vào **Thông tin cá nhân** lưu trường/đơn vị; admin kiểm tra ở **Người dùng**.

Trước khi admin công bố bản ghi sự kiện Diễn đàn, mục Diễn đàn dẫn tới thông tin chương trình có sẵn; không tự tạo đăng ký giả. Sau khi có sự kiện công khai, đường dẫn này mở chi tiết sự kiện tương ứng.

Lệnh này chạy website với database PGlite trong bộ nhớ, áp dụng các migration vào database thử, mô phỏng Auth và lưu tệp trong bộ nhớ. Không đọc `.env`, không kết nối Supabase production, không gửi email thật. Không dùng `npm run dev` để thử ghi dữ liệu vì cấu hình hiện tại của lệnh đó trỏ tới database thật.

## Tài khoản có sẵn

| Vai trò | Email | Mật khẩu |
| --- | --- | --- |
| Người nộp | `owner@local.invalid` | `Local-QA-123456` |
| Người nộp khác | `other@local.invalid` | `Local-QA-123456` |
| Quản trị | `admin@local.invalid` | `Local-QA-123456` |

Đây là tài khoản giả chỉ có ở môi trường thử; không dùng tài khoản thật để thử. Để đăng ký mới, dùng địa chỉ giả, rồi mở **http://127.0.0.1:54329/__qa**, tải lại và bấm **Xác nhận email thử** trước khi đăng nhập. Trang này cũng hiển thị yêu cầu email mô phỏng, không có thư được gửi đi.

## Thứ tự kiểm tra

- [ ] Chưa đăng nhập: xem trang chủ, Diễn đàn, tin bài, sự kiện, danh bạ; mở/tải tài liệu và in mẫu xác nhận giảng viên; thử trên màn hình điện thoại.
- [ ] Đăng nhập sai mật khẩu rồi đăng nhập đúng bằng `owner`; thử mở trang quản trị và kiểm tra bị từ chối.
- [ ] Người nộp: nhập hồ sơ Diễn đàn, thử thiếu trường/tệp, lưu nháp, tải lại trang, kiểm tra nội dung giữ nguyên; tải đủ tệp thật và gửi; kiểm tra khóa sửa sau gửi.
- [ ] Đăng xuất, đăng nhập `admin`: mở hồ sơ vừa gửi, xem/tải tệp, yêu cầu bổ sung với nhận xét.
- [ ] Trở lại `owner`: kiểm tra nhận xét, bổ sung và gửi lại. Trở lại admin: kiểm tra phiên bản cũ/mới, nhập phiếu đánh giá, kết quả xét chọn. Người nộp kiểm tra kết quả và xác nhận tham dự.
- [ ] Đăng nhập `other`: kiểm tra không đọc/sửa hồ sơ riêng của `owner`.
- [ ] Người nộp: tạo hồ sơ CLB chính thức và liên kết, lưu nháp rồi gửi. Admin kiểm tra minh chứng, ghi quyết định; kiểm tra danh bạ phản ánh đúng tư cách. Thử đề nghị tạm dừng/rút tên và validation báo trước 15 ngày.
- [ ] Admin: tạo tin bài, xem trước/lưu nháp, tải ảnh/PDF, công bố rồi gỡ; dùng cửa sổ riêng chưa đăng nhập để kiểm tra công khai/riêng tư.
- [ ] Admin: tạo/công bố sự kiện. Dùng hai tài khoản người nộp thử đăng ký, danh sách chờ, hủy; admin kiểm tra người tham gia và xuất CSV. Đặt thời gian sự kiện phù hợp để thử điểm danh và phản hồi sau sự kiện.
- [ ] Thử tải lại trang, đăng xuất/đăng nhập lại, nút quay lại, lỗi nhập liệu, tệp sai loại/quá dung lượng và bố cục ở nhiều chiều rộng.

Đăng xuất trước khi đổi tài khoản. Có thể dùng cửa sổ ẩn danh để đăng nhập tài khoản thứ hai song song. Chỉ dữ liệu trong cùng phiên chạy QA được giữ khi tải lại trang. **Dừng bằng Ctrl+C và chạy lại sẽ xóa toàn bộ hồ sơ, tài khoản đăng ký thêm và tệp thử**. Ba tài khoản mẫu được tạo lại.

## Giới hạn của môi trường thử

- Hạn nhận hồ sơ thử được mở từ hôm qua đến ngày mai để thao tác; không đổi hạn trên website thật.
- Đây là môi trường QA mô phỏng Auth/Storage, không phải bộ Supabase đầy đủ. Email xác nhận, đường dẫn khôi phục mật khẩu, PKCE, chữ ký JWT, URL ký của dịch vụ thật và worker gửi thư cần thử tiếp trên một Supabase staging riêng.
- Các điều kiện chờ theo ngày vẫn có hiệu lực. Không thể kết luận luồng 15 ngày hoàn tất chỉ bằng thao tác liên tục trong một buổi; kiểm thử SQL đã có kiểm tra điều kiện thời gian.
- Dùng PDF/ảnh thật để kiểm tra trình duyệt mở tệp. Bộ test tự động dùng một số byte fixture nên không thay thế kiểm tra hiển thị PDF/ảnh.
- Chưa xác nhận trực quan trên trình duyệt bằng công cụ tự động trong phiên này. Bạn có thể ghi lỗi theo: tài khoản, trang, bước thao tác, kết quả mong đợi, kết quả thực tế.

Kiểm thử tự động: chạy `npm.cmd test`. Báo cáo các kiểm thử trước đó và phần cần kiểm tra với dịch vụ thật ở `docs/LOCAL_QA_REPORT.md`; danh sách kiểm tra chi tiết ở `status.md`.
