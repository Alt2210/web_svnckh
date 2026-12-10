# Xem hồ sơ Admin và tệp đính kèm — local QA

Chỉ sửa local, chưa commit/push, chưa triển khai. Không đọc `.env` hay kết nối Supabase thật khi chạy `dev:qa`. Hồ sơ mẫu nằm trong bộ nhớ và được tạo lại khi khởi động. Mọi file thí sinh thật giữ nguyên.

## Chạy và đăng nhập

```powershell
npm.cmd run dev:qa -- --port=5190 --api-port=54330
```

- Website: http://127.0.0.1:5190
- Trang tài khoản QA: http://127.0.0.1:54330/__qa
- Admin: `admin@local.invalid` — mật khẩu `Local-QA-123456`.
- Sự kiện mẫu: `[QA] Diễn đàn 2026 — xem hồ sơ và tệp`.
- Trang hồ sơ: http://127.0.0.1:5190/#/admin/su-kien/fa000000-2026-4000-8000-000000000010/dang-ky

## Test bằng bản sao dữ liệu thật

Ngày 10/12/2026 đã tạo bản sao riêng theo yêu cầu. Dữ liệu JSON và bytes tệp nằm trong `.local-backups/qa-real-<timestamp>/` ở ngoài repository `main`. Không đưa thư mục này lên Git. Chạy từ `main`, thay `<timestamp>` bằng tên thư mục bản sao:

```powershell
npm.cmd run dev:qa -- --port=5190 --api-port=54330 --snapshot=../.local-backups/qa-real-<timestamp>/snapshot.json
```

- Vẫn đăng nhập bằng Admin QA bên trên. Không sao chép mật khẩu, token hoặc phiên đăng nhập thật; không đăng nhập QA bằng mật khẩu tài khoản thật.
- Website và Storage QA chỉ dùng bản sao trong bộ nhớ, không đọc `.env`, không kết nối database thật và không gửi mail thật. Khởi động lại với cùng tham số sẽ nạp lại bản sao, bỏ thay đổi thử trong bộ nhớ.
- Bản sao 10/12 có 5 hồ sơ mới, 1 hồ sơ đã nộp theo luồng cũ và 3 bản nháp cũ. Trang tổng hợp phải có 6 hồ sơ đã nộp. Đường dẫn: http://127.0.0.1:5190/#/admin/su-kien/8fb3dd9a-923e-4ec9-852e-a4255843614c/dang-ky
- Đã đối chiếu số dòng các bảng, checksum SHA-256 của 40 tệp, câu trả lời gốc, đăng nhập Admin và quyền chặn tài khoản QA không liên quan. Không sao chép hàng đợi mail, lịch sử audit hệ thống hay quyền Admin của người dùng thật.
- [ ] Test mở cả hồ sơ mới và cũ; xem ảnh/PDF/Word; tải ZIP và đối chiếu 6 hồ sơ với danh sách.
- [ ] Test thay đổi trạng thái trên bản sao rồi khởi động lại; xác nhận website thật không bị ảnh hưởng.

## Checklist thử nghiệm

- [ ] Mở QA-HS-001: thấy các nhóm câu hỏi, nguyên văn trả lời nhiều dòng, hai thành viên, người trình bày, ảnh/thẻ và cam kết; không còn JSON thô trong bảng.
- [ ] Mở QA-HS-002: thiếu mục tùy chọn được ghi rõ, không dùng câu trả lời của hồ sơ trước.
- [ ] PDF xem đủ các trang; DOCX xem toàn bộ trang và thử zoom.
- [ ] Excel mở sheet Kết quả nghiên cứu, đi tới dòng 205, đổi sang sheet Ghi chú. Thử quay lại trang đầu.
- [ ] Ẩn/hiện tệp; nút Tải lại liên kết lấy lại quyền xem nếu signed URL đã hết hạn.
- [ ] Tệp `.custom` được báo chưa hỗ trợ, vẫn giữ nút tải bản gốc. Không bị lỗi toàn hồ sơ.
- [ ] ZIP hành chính: giải nén toàn bộ, mở BAT-DAU.html; chọn hồ sơ để mở 01-ho-so.html, bấm đúng tệp; xem CSV tổng hợp và du-lieu-goc.json có đủ nhóm thành viên.
- [ ] ZIP phản biện: chỉ có tệp được đánh dấu ẩn danh; không có bảng ánh xạ, JSON hành chính hay ảnh/thẻ. BTC vẫn phải kiểm tra nội dung/metadata bài trước khi gửi chuyên gia.
- [ ] Xem hồ sơ CLB: bản xem dùng snapshot đúng phiên bản nộp và tệp của snapshot. Không làm đổi quyết định/nhận xét/hồ sơ gốc.
- [ ] Hồ sơ Diễn đàn theo luồng cũ vẫn xem được thông tin và tệp ngay trong trang.

## Kiểm tra một đầu mối hồ sơ Diễn đàn (local)

- [ ] Trong quản trị sự kiện chỉ có một mục Hồ sơ Diễn đàn; không còn liên kết riêng Hồ sơ trước đây/Hồ sơ nghiên cứu.
- [ ] Danh sách và ZIP hành chính bao gồm hồ sơ đã nộp từ biểu mẫu sự kiện và luồng Diễn đàn cũ. Bản nháp không tính là đã nộp; hai hồ sơ thực tế cùng tài khoản vẫn được giữ riêng.
- [ ] Mẫu QA có 2 hồ sơ biểu mẫu sự kiện và 1 hồ sơ luồng cũ. Sau khi khởi động lại QA, danh sách phải có đủ 3 hồ sơ; tệp PDF của hồ sơ cũ mở được.
- [ ] Nút bắt đầu hồ sơ và đích đến sau đăng nhập `next=forum` dẫn thẳng tới Đăng ký sự kiện. Đường dẫn lịch sử vẫn được giữ để không mất quyền xem/xử lý hồ sơ cũ.
- [ ] Mở và xuất hồ sơ không làm thay đổi dữ liệu gốc; nếu một nguồn bị lỗi phải báo lỗi, không hiển thị danh sách thiếu như đã tải thành công.

## Phạm vi định dạng hỗ trợ

- PDF: bộ đọc PDF tích hợp của trình duyệt.
- Word DOCX: giữ các thành phần bố cục mà docx-preview hỗ trợ; không đảm bảo giống Microsoft Word từng pixel.
- Excel XLSX/XLS/XLSM/XLSB/ODS: xem dữ liệu đã lưu của tất cả sheet, phân trang 100 dòng; không chạy macro, không tính lại công thức, không tái tạo đầy đủ biểu đồ/định dạng Excel.
- Ảnh JPG/PNG/WebP/GIF/BMP; văn bản TXT/MD/CSV/JSON/XML/YAML/LOG.
- DOC nhị phân cũ, file có mật khẩu, HEIC, PowerPoint và định dạng đặc thù chưa được giải mã trực tiếp; cần mở bản gốc hoặc chuyển đổi sang PDF/DOCX. Chưa có dịch vụ chuyển đổi server cho các định dạng này. Không gửi hồ sơ riêng tư sang Google/Microsoft Viewer.

## Ghi chú dữ liệu và giới hạn

- Các câu hỏi dùng `form_snapshot` của hồ sơ; chỉ fallback về biểu mẫu sự kiện khi hồ sơ cũ chưa có snapshot. Trường dữ liệu bổ sung vẫn hiển thị và được xuất.
- Mở tệp dùng signed URL qua service hiện có, giữ RLS và bucket riêng tư. Không có migration hoặc thay đổi quyền.
- Các mẫu PDF/Word trong QA dùng tài liệu công khai sẵn có để kiểm tra nhiều trang, không phải hồ sơ thí sinh.
- Giới hạn xem trước 25 MB/tệp; bảng tính quá lớn sẽ báo lỗi có hướng dẫn thay vì treo trang.
- Kiểm tra trực quan bằng công cụ chụp bị automatic approval review từ chối do Chrome đang ở trang YouTube ngoài phạm vi QA; không coi đây là bằng chứng đã kiểm tra trực quan. Đã kiểm thử UI bằng React/JSDOM và luồng SQL/RLS cục bộ.
