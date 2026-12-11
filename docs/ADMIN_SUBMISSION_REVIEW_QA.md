# Xem hồ sơ Admin và tệp đính kèm — local QA

Hướng dẫn kiểm thử các chức năng quản trị hồ sơ. Khi chạy `dev:qa`, hệ thống không đọc `.env` hay kết nối Supabase thật. Hồ sơ QA nằm trong bộ nhớ và được nạp lại khi khởi động; mọi thao tác thử không ghi vào dữ liệu nguồn.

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

## Bổ sung ngày 11/12 — sửa hồ sơ, lọc lĩnh vực và Excel

- Trong danh sách, chọn **Lĩnh vực** và tìm theo mã/đề tài/tên/email. Mỗi lựa chọn có số lượng; **Xóa bộ lọc** để quay lại toàn bộ. Lĩnh vực lấy từ câu trả lời đã nộp, không đổi phân loại gốc.
- Mở hồ sơ → **Chỉnh sửa hồ sơ / bổ sung giấy tờ**. Sửa thông tin hoặc chọn tệp thay thế, ghi **Lý do chỉnh sửa / bổ sung**, rồi lưu. Mã, ngày nộp, trạng thái, snapshot câu hỏi và tệp cũ giữ nguyên. Cam kết chỉ đọc. Hồ sơ thay đổi ở phiên khác sẽ bị chặn ghi đè và yêu cầu tải lại.
- Dưới bản xem có **Lịch sử Admin chỉnh sửa**. Database lưu nội dung trước/sau và người thực hiện; lịch sử chỉ Admin đang hoạt động được đọc.
- Nút chính **Tải bảng tổng hợp** tải ngay Excel, không cần chọn thêm. Mũi tên nhỏ bên cạnh mở **Hồ sơ đầy đủ** và **Tài liệu gửi Hội đồng**. Không có nút CSV riêng. Các lựa chọn áp dụng đúng danh sách đang lọc.
- Bảng danh sách dành đủ độ rộng cho lĩnh vực, ngày nộp và thao tác; tiêu đề cột và nút Xem hồ sơ không tách dòng. Tên đề tài/thành viên quá dài rút gọn trên danh sách, rê chuột để xem đủ hoặc mở hồ sơ. Màn hình nhỏ dùng cuộn ngang.
- Cột Hồ sơ cố định ở mép phải khi cuộn ngang; bảng giảm chiều rộng tối thiểu để đủ năm cột trên desktop. Không xóa cột hay nút Xem hồ sơ.
- Tên file dùng nội dung tải về và giờ Việt Nam: `Bảng tổng hợp DD_MM_YYYY HH-MM-SS.xlsx`, `Hồ sơ đầy đủ DD_MM_YYYY HH-MM-SS.zip`, `Tài liệu gửi Hội đồng DD_MM_YYYY HH-MM-SS.zip`. Dùng dấu gạch ngang ở phần giờ vì Windows không cho dấu hai chấm trong tên file. Tên các tệp gốc do người nộp tải lên không đổi.
- Excel mở ngay trang ba cột **Thông tin cá nhân / nhóm – Giới thiệu đề tài – Câu hỏi gửi Hội đồng**, theo từng lĩnh vực; trang `Danh sách` đặt cuối. Mỗi hồ sơ có dải tiêu đề vàng, khung bảng, tiêu đề cột đen trên nền trắng. Chỉ xuất mục có dữ liệu thực tế trong hồ sơ; bỏ hẳn nhãn và khoảng trống của mục chưa đăng ký. Không tự thêm các mục tính mới/đóng góp khoa học hoặc thành tích khoa học công nghệ. Không hiển thị mã kỹ thuật/UUID trong thông tin nhóm.
- Mỗi cột nội dung nằm trong một ô liền mạch; đoạn văn gốc giữ nguyên, Excel tự ngắt dòng theo từ. Ô dài được gộp dọc qua các hàng hỗ trợ có cùng chiều cao ở cả ba cột, không còn đường kẻ cắt ngang từng đoạn 12 dòng. Chỉ chia ô khi vượt giới hạn ký tự của Excel; không mất nội dung. Chuỗi bắt đầu bằng `=` là văn bản, không chạy công thức.
- Hồ sơ đầy đủ giữ thông tin gốc và tệp đính kèm; tài liệu gửi Hội đồng giữ gói ẩn danh hiện có. Các bảng xuất có dữ liệu cá nhân, phục vụ nội bộ BTC.
- [ ] Sửa thử một thông tin và bổ sung PDF trên từng nguồn hồ sơ cũ/mới; xem lại tệp mới, lịch sử và tệp gốc vẫn tồn tại.
- [ ] Mở cùng hồ sơ ở hai tab: lưu tab thứ nhất, tab thứ hai phải báo xung đột thay vì ghi đè.
- [ ] Chọn lĩnh vực, tìm thành viên, xuất Excel và đối chiếu đúng số hồ sơ; mở file bằng Excel/LibreOffice kiểm tra ba cột.
- [ ] Khởi động lại QA để nạp lại bản sao ban đầu; website thật giữ nguyên dữ liệu nguồn.

Migration `202612110013_admin_intake_edits.sql` đã được áp dụng trước giao diện khi phát hành ngày 11/12/2026. Trước đó đã sao lưu ngoài Git và kiểm tra trong cùng giao dịch rằng mọi hàng nghiệp vụ/metadata Storage cũ không thay đổi. Không chạy nghiệp vụ sửa hồ sơ thật chỉ để test; dùng QA và bản sao riêng cho các tình huống kiểm thử.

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
