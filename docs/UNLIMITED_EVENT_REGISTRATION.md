# Sự kiện nhận đăng ký không giới hạn

Trong Admin → Sự kiện → Thông tin sự kiện, chọn **Không giới hạn số lượng đăng ký** và lưu. Sự kiện mới vẫn mặc định giới hạn 50 chỗ; Admin có thể bật/tắt theo từng sự kiện.

Khi bật:

- Trang chi tiết và thẻ sự kiện công khai không hiện số chỗ, tỷ lệ đã đăng ký hoặc thanh tiến trình. Không hiển thị dòng `0 / 50 chỗ đã xác nhận`.
- Đăng ký mới được ghi nhận, không chuyển sang danh sách chờ do đầy chỗ. Những lượt chờ hợp lệ hiện có được chuyển theo thứ tự khi Admin bật chế độ này.
- Hạn đăng ký, yêu cầu xác minh email, quyền quản lý, trạng thái sự kiện và kiểm tra biểu mẫu tiếp tục áp dụng.
- Admin vẫn xem được tổng số đăng ký để quản lý. Số chỗ giới hạn cũ được giữ để dùng khi tắt chế độ không giới hạn; hệ thống từ chối giới hạn thấp hơn số người đã xác nhận, không tự hủy người đã đăng ký.

## Triển khai

Migration `202612060011_unlimited_event_registration.sql` thêm `events.is_unlimited`, mặc định false, và cập nhật RPC lưu/đăng ký cùng chuyển danh sách chờ. Migration không viết lại sự kiện, hồ sơ hoặc đăng ký cũ. Các client cũ bỏ qua trường mới vẫn giữ chế độ hiện có khi sửa sự kiện.

Đã sao lưu dữ liệu production và áp dụng 011 trong một transaction đối chiếu các bản ghi gốc public/Auth/Storage. Sau đó bật không giới hạn cho Diễn đàn “Sinh viên nghiên cứu khoa học” năm 2026 bằng RPC Admin. Biểu mẫu, tên chính thức, lịch, carousel và dữ liệu khác được giữ nguyên. Giới hạn tuyển chọn tối đa 20 nhóm theo Thể lệ không thay đổi.

## Kiểm thử

- SQL/RLS: vượt số chỗ cũ; tự chuyển các lượt chờ hợp lệ; giữ ID/ngày xếp hàng; từ chối người không có quyền; vẫn đóng nhận đăng ký theo cấu hình; từ chối giảm giới hạn dưới số đã xác nhận; rollback và chạy lại migration không sửa dữ liệu.
- UI: mở lại sự kiện không giới hạn, bật/tắt và lưu; kiểm tra số chỗ và thanh tiến trình không xuất hiện ở trang công khai khi bật.
- Các bài test dùng database cô lập, không tạo tài khoản, sự kiện hay đăng ký QA trên production.
