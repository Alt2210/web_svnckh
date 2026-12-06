# Đối chiếu thông tin Diễn đàn với DOCX gốc

Ngày đối chiếu: 06/12/2026. Nguồn trong thư mục `docs/` của workspace (nằm ngoài thư mục repository `main/`):

- `SVNCKH_Ke hoach Dien dan SVNCKH RIVF.docx`.
- `SVNCKH_The le Dien dan SVNCKH RIVF.docx`.
- `SVNCKH_Quy che Mang luoi SVNCKH_v2.docx`.

| Thông tin | Nguồn | Nội dung dùng trên web |
| --- | --- | --- |
| Tên chính thức | Tiêu đề và phần mở đầu Kế hoạch; tiêu đề Thể lệ | Diễn đàn “Sinh viên nghiên cứu khoa học” năm 2026 |
| Bối cảnh | Kế hoạch II | Trong khuôn khổ Hội nghị quốc tế lần thứ 20 về Công nghệ Tính toán và Truyền thông, RIVF 2026, diễn ra 18–20/12/2026. VinUni đăng cai hội nghị; IEEE và IEEE Vietnam Section đồng bảo trợ chuyên môn hội nghị. |
| Thời gian, địa điểm | Kế hoạch II.1; Thể lệ Điều 5 | Thứ Bảy 19/12/2026, Trường Đại học VinUni, TP. Hà Nội. Nhận thẻ từ 08:30. |
| Cuối chương trình | Thể lệ Điều 5 | 18:30–18:45: nhận xét, công bố 03 Dự án triển vọng, trao chứng nhận. Gala buổi tối; tài liệu không ấn định giờ kết thúc Gala. Bỏ giờ 20:00 tự đặt trước đây. `ends_at` dùng mốc 18:45 của phần lịch có giờ cụ thể; giao diện và mô tả giải thích riêng Gala. |
| Đơn vị tổ chức | Kế hoạch IV | CYTAST; Phòng Tài năng trẻ là đơn vị thường trực, phối hợp Ban Điều hành lâm thời Mạng lưới và BTC RIVF. |
| Đối tượng, hồ sơ | Thể lệ Điều 1–2 | Sinh viên đại học/cao đẳng; cá nhân hoặc nhóm tối đa 03 người; 01 đại diện trình bày. Nghiên cứu đang tiến hành có kết quả bước đầu; tóm tắt IEEE 02–04 trang ẩn danh, xác nhận giảng viên, thông tin nhóm và ảnh minh chứng. |
| Xét chọn | Kế hoạch II.2; Thể lệ Điều 3 | Tối đa 20 nhóm do Hội đồng tuyển chọn. Hai chuyên gia phản biện độc lập; chênh quá 1,0 mời người thứ ba. |
| Tiến độ | Thể lệ Điều 5 | Phát động 03/12; đóng nhận hồ sơ 10/12; phản biện 11–13/12; xét chọn và thông báo 14/12; tổ chức 19/12. Hết ngày 10/12 và cách tính bổ sung 24 giờ giữ theo chỉ dẫn đã được chủ dự án xác nhận. |
| Quyền lợi | Thể lệ Điều 4 | Dành cho sinh viên được lựa chọn: tham dự ngày RIVF 19/12, ăn trưa/Gala, phản biện, chứng nhận CYTAST; 03 Dự án triển vọng được hỗ trợ 3.000.000 đồng/dự án, kết nối cố vấn/giải thưởng. Sinh viên chủ động di chuyển, lưu trú. |
| Liên hệ hồ sơ | Thể lệ Điều 6 | Vũ Ngọc Minh Anh, 0949669604, tainangtrecytast@gmail.com. |
| Liên hệ tổ chức | Kế hoạch IV | (024) 3577 2353 hoặc Đoàn Quang Trung, 0344 268 982. |
| Cơ quan thường trực | Quy chế Điều 1; Kế hoạch IV | Trung tâm Phát triển Khoa học, Công nghệ và Tài năng trẻ; số 7 Xã Đàn, phường Kim Liên, TP. Hà Nội. |

## Phạm vi cập nhật

- Tên/mô tả thống nhất trong `lib/forum.ts`; dùng lại cho trang thông tin, fallback danh mục, hồ sơ cũ và mẫu tạo sự kiện Admin. Đổi nhãn tài liệu đọc trên web, không sửa nội dung DOCX gốc.
- Sự kiện production được sửa tại cùng ID `8fb3dd9a-923e-4ec9-852e-a4255843614c`: tên, mô tả, địa điểm và mốc cuối phần lịch có giờ cụ thể. Có bản sao trước sửa; transaction đối chiếu các trường còn lại.
- Giữ 50 chỗ theo xác nhận của chủ dự án và quyền Admin điều chỉnh. Hiển thị rõ số chỗ/trạng thái đăng ký hệ thống không thay kết quả xét chọn tối đa 20 nhóm hoặc thư mời BTC.
- Giữ nguyên biểu mẫu 12 trường/cụm trường, mã câu hỏi, hồ sơ, câu trả lời, tệp và thứ tự carousel. Không tạo sự kiện mới, không nhập dữ liệu QA.
- SHA-256 của DOCX Kế hoạch và Thể lệ đang tải trên web trùng file gốc trong workspace. Bản đọc trực tuyến có nội dung gốc; số/ngày ban hành còn trống được giữ nguyên.

## Kiểm chứng

Build Pages/TypeScript đạt. Ca render công khai xác nhận tên chính thức, mốc 18:45 và nội dung không ấn định giờ kết thúc Gala. Các luồng khách, đăng nhập, hồ sơ và form được kiểm tra bằng bộ test SQL/RLS cô lập. Kết quả toàn bộ test và deploy được cập nhật trong `status.md`.
