# Xem trước tài liệu nhiều định dạng

Trang Kế hoạch, Thể lệ, Quy chế và phần xem trước Quy chế ở mục Tham gia dùng bản DOCX gốc để dựng trang Word. Font, lề, bảng, header/footer và ngắt trang có trong file được đọc bằng `docx-preview`; CSS tài liệu được tách trong Shadow DOM để theme website không làm sai bố cục. Có phóng to, thu nhỏ và vừa chiều rộng. Bản đọc HTML trước đây được giữ ở mục mở rộng riêng, không dùng làm bản Word mặc định.

| Định dạng | Cách xem |
| --- | --- |
| Word `.docx` | Dựng từ file gốc trong trình duyệt, có zoom; dùng lề/font/bảng/ngắt trang lưu trong tài liệu. |
| PDF | Bộ xem PDF của trình duyệt. |
| JPG, JPEG, PNG, WebP, GIF, BMP | Xem ảnh, giữ tỷ lệ. |
| TXT, CSV, Markdown, LOG | Văn bản thuần; đọc UTF-8 hoặc UTF-16 có BOM; không thực thi HTML/script. |
| Word `.doc` cũ, định dạng khác | Thông báo chưa hỗ trợ xem trực tiếp và nút tải bản gốc. Có thể mở bằng ứng dụng phù hợp hoặc cung cấp DOCX/PDF. |

Tin tức/sự kiện có nút Xem trước cạnh tài liệu đính kèm. Phần xem trước Quy chế chỉ tải bộ xem Word khi người dùng mở khối xem trước. Tất cả trường hợp giữ nút tải bản gốc, gồm lúc tệp lỗi, có mật khẩu hoặc tải thất bại.

## Giới hạn và dữ liệu

- Xem tại trình duyệt, không gửi tài liệu hay URL tệp sang Google/Microsoft hoặc dịch vụ xem bên ngoài.
- Không sửa, chuyển đổi hoặc ghi đè tài liệu gốc; không đổi hồ sơ/đăng ký/quyền truy cập.
- Giới hạn xem trực tiếp 25 MB. Tài liệu Word có tính năng đặc biệt có thể hiển thị khác Word trên máy; không cam kết tự phân trang lại y hệt Word. Dùng bản gốc hoặc PDF khi cần bố cục in hoàn toàn cố định.
- Không dựng HTML altChunk của DOCX. Chặn handler/script và liên kết không an toàn trong nội dung dựng. URL đối tượng được thu hồi khi đóng/đổi tài liệu.
- Thư viện chỉ tải riêng khi mở Word. Tham khảo API: https://github.com/VolodymyrBaydalka/docxjs.

## Kiểm chứng

Đã render trực tiếp cả 3 DOCX gốc trong kiểm thử DOM, xác nhận tiêu đề, trang giấy/lề/font và bảng Word; kiểm tra component có zoom, PDF/ảnh/văn bản Unicode, HTML không thực thi, định dạng chưa hỗ trợ và lỗi tải vẫn có đường tải gốc. Toàn bộ 78 test đạt dưới TZ=UTC, không bỏ qua (30 root, 14 frontend, 34 backend); build Pages/TypeScript và whitespace đạt. Chưa nghiệm thu bằng ảnh chụp trên mọi trình duyệt/thiết bị hoặc mọi tính năng Word.
