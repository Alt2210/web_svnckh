# Đối chiếu yêu cầu Diễn đàn và đăng ký CLB

Đối chiếu ngày 06/12/2026, theo checklist chủ dự án và ba DOCX gốc. Tên chính thức giữ theo Kế hoạch: **Diễn đàn “Sinh viên nghiên cứu khoa học” năm 2026**.

## 2. Trang thông tin và thu hồ sơ Diễn đàn

- [x] **Thông báo tại màn hình đầu trang chủ.** Dải thông báo trước hero lấy tiêu đề, thời gian, địa điểm, hạn đăng ký và liên kết từ sự kiện công khai được ghim trong Admin. Ghim/Bỏ ghim điều khiển banner; tự ẩn tại giờ kết thúc, chỉ hiển thị sự kiện còn ở trạng thái đã công bố. Nếu nhiều sự kiện được ghim, ưu tiên ngày bắt đầu sớm nhất trong số sự kiện chưa kết thúc. Không còn nội dung Diễn đàn cố định trong code. Dùng màu và nút của theme hiện có.
- [x] **Đầu mục Sự kiện.** Đã bật ghim cho sự kiện production hiện có; giữ vị trí 1 trong carousel. Không tạo bản ghi trùng. Ghim và carousel là hai cấu hình độc lập, Admin chỉnh được.
- [x] **Tài liệu công bố.** Trang thông tin có xem/tải Kế hoạch, Thể lệ, mẫu IEEE hai cột và trang xác nhận giảng viên để in/lưu PDF. Bổ sung liên kết tải DOCX trực tiếp ở trang chi tiết. Mẫu xác nhận hiện là mẫu tham khảo theo Thể lệ, được ghi rõ; chưa có mẫu riêng của BTC được cung cấp để thay thế.
- [x] **Thông tin đề tài và câu hỏi Hội đồng.** Mẫu form gồm tên đề tài, lĩnh vực, thông tin nghiên cứu và câu hỏi Hội đồng.
- [x] **Thông tin nhóm.** Nhóm 01–03 sinh viên, đúng 01 đại diện trình bày, họ tên/trường/ngành/năm học/email, CLB nếu có; ảnh chân dung và thẻ sinh viên từng thành viên. Kiểm tra số thành viên/đại diện và quyền tệp trên server.
- [x] **Tài liệu hồ sơ.** Tóm tắt mở rộng IEEE 02–04 trang ẩn danh và xác nhận giảng viên PDF, cùng các ô cam kết. Form đã mở ở sự kiện thật; giữ nguyên mã câu hỏi và dữ liệu cũ.
- [x] **Quản trị hồ sơ.** Trong Admin → Sự kiện → chọn Diễn đàn có tab **Hồ sơ Diễn đàn** cho form hiện tại. Hồ sơ của luồng cũ giữ tại **Hồ sơ nghiên cứu trước đây**. Không thêm Diễn đàn vào năm mục Admin chính.
- [x] **Mã ẩn danh khi xuất.** Mã sinh tự động trong database. ZIP phản biện chỉ lấy trường tài liệu đánh dấu ẩn danh; mã xuất hiện trong thư mục và ngay tên file, ví dụ `MA-HO-SO/MA-HO-SO-tai-lieu-phan-bien-1.pdf`. CSV ánh xạ và gói hành chính tách riêng. Không đổi tên/xóa file gốc. BTC vẫn cần kiểm tra nội dung và metadata PDF trước khi gửi chuyên gia.

Đường dẫn:

- Thông tin: `/#/su-kien/dien-dan-svnckh-2026`.
- Form: `/#/su-kien/dang-ky/8fb3dd9a-923e-4ec9-852e-a4255843614c`.
- Hồ sơ Admin: `/#/admin/su-kien/8fb3dd9a-923e-4ec9-852e-a4255843614c/dang-ky`.

## 3. Tham gia và hồ sơ CLB

- [x] **Xem/tải Quy chế tại quy trình 04 bước.** Đã có cả hai nút ở mục Tham gia.
- [x] **Xem trước Quy chế tại chỗ.** Bổ sung khối mở rộng, có vùng cuộn và hỗ trợ bàn phím, dùng cùng bộ đọc với trang tài liệu đầy đủ. Hiển thị toàn bộ nội dung và bảng phụ lục. DOCX tải xuống có SHA-256 trùng `SVNCKH_Quy che Mang luoi SVNCKH_v2.docx`; không sửa bản gốc hoặc điền số/ngày ban hành đang trống.
- [x] **Phân loại đăng ký.** Thành viên chính thức/Câu lạc bộ liên kết; điều kiện và quyền riêng theo Quy chế.
- [x] **Danh sách chuẩn.** 34 tỉnh/thành phố và các nhóm lĩnh vực; giá trị cũ được giữ để xem/cập nhật, không tự chuyển dữ liệu.
- [x] **Tiêu chí hồ sơ.** Năm thành lập và khoảng hoạt động, minh chứng thành lập/công nhận, đầu mối Ban Chủ nhiệm, giảng viên/nhà khoa học cố vấn, cơ cấu/kế hoạch và đồng ý Quy chế.
- [x] **Danh sách thành viên.** Có phần giới thiệu trên trang chủ và trang `/#/thanh-vien`, hiển thị CLB theo quyết định đã công bố, lọc và thông tin quyết định. Production hiện có 0 CLB công bố đang hiệu lực; không tự công nhận hoặc công khai dữ liệu CLB cũ khi chưa có quyết định.

## Bảo toàn dữ liệu và kiểm chứng

Đợt này chỉ ghi cấu hình ghim của sự kiện thật; các bổ sung còn lại là giao diện/nhãn/xuất file. Giữ nguyên sự kiện, biểu mẫu, câu trả lời, tệp và trạng thái không giới hạn đăng ký. Không thêm dữ liệu QA lên production.

Kiểm thử tập trung đã đạt: thông báo đứng trước hero; nội dung Quy chế đến Điều 18 và bảng phụ lục; tab hồ sơ đúng sự kiện; ZIP có mã trong tên file và không kèm CSV/tệp hành chính. Build Pages/TypeScript và whitespace đạt. Kết quả toàn bộ bộ test được ghi trong `status.md` và `LOCAL_QA_REPORT.md`.

Bổ sung 07/12/2026: đã sửa lỗi giới hạn ngày hiệu lực không thống nhất giữa UTC/Vietnam phát hiện khi CI chạy qua nửa đêm. Migration 012 không sửa dữ liệu đã có. Toàn bộ 76 test đạt dưới TZ=UTC, build đạt; có test biên ngày/năm Việt Nam.

Bổ sung 07/12/2026: phần xem trước Quy chế/tài liệu đã dùng renderer DOCX gốc để giữ bố cục; bản đọc HTML nằm ở mục riêng. Thêm xem PDF, ảnh và văn bản thuần cho tệp đính kèm, giữ tải gốc và fallback cho định dạng không hỗ trợ. Xem DOCUMENT_PREVIEW.md.
