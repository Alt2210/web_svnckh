# Gửi email xác thực qua Resend

## Trạng thái

Chưa kích hoạt Resend trên Supabase. Cần tài khoản Resend, tên miền gửi mail đã được xác minh và cấu hình SMTP trong Supabase. Không cần đổi database, tạo lại tài khoản hay đưa Resend API key vào frontend.

Frontend đã bổ sung phân biệt lỗi hạn mức email với lỗi quá nhiều request, chống request đồng thời và tạm dừng gửi lại 60 giây trên cùng trình duyệt/các tab. Chỉ lưu timestamp trong localStorage, không lưu email hoặc mật khẩu. Đây là chống gửi lặp, không thay thế SMTP và không bảo đảm quota phía dịch vụ sẽ hết sau 60 giây.

## 1. Tài khoản và tên miền gửi

1. Tạo tài khoản tại https://resend.com/ bằng email do chủ dự án quản lý.
2. Mở Domains và thêm tên miền gửi do đơn vị cho phép. Có thể dùng subdomain riêng, ví dụ `auth.tainangviet.vn` nếu được chủ tên miền chấp thuận; không cần đổi subdomain website `svnckh.tainangviet.vn`.
3. Resend cung cấp bản ghi DNS xác minh. Thêm đúng tên/loại/giá trị tại Cloudflare đang quản lý tên miền. Không ghi đè MX/SPF của hệ thống email đang hoạt động; dùng đúng subdomain và bản ghi Resend cung cấp.
4. Chờ trạng thái Verified. Không tự đoán DKIM, SPF hoặc MX; lấy giá trị từ chính tài khoản Resend.
5. Chọn sender thuộc tên miền đã xác minh, ví dụ `no-reply@auth.tainangviet.vn`, tên hiển thị `SVNCKH-NET`.

## 2. Kết nối Supabase

Có thể dùng tích hợp chính thức [Resend với Supabase](https://supabase.com/partners/catalog/resend), hoặc mở project Supabase → Authentication → Email → SMTP Settings và bật Custom SMTP.

| Trường | Giá trị |
| --- | --- |
| Sender email | Email thuộc domain đã Verified |
| Sender name | SVNCKH-NET |
| Host | smtp.resend.com |
| Port | 465 |
| Username | resend |
| Password | API key Resend, nhập trực tiếp trong Supabase |

Không gửi key vào chat, commit Git hoặc đặt trong biến `VITE_`. Supabase lưu SMTP phía backend và tiếp tục tạo/kiểm tra token xác minh; Resend chỉ chuyển email.

Đọc [hướng dẫn SMTP chính thức](https://resend.com/docs/send-with-supabase-smtp). Giữ Confirm email bật. Kiểm tra Send Email Hook nếu từng cấu hình, để không nhầm đường gửi với SMTP.

## 3. URL, giới hạn và kiểm tra

- Site URL: `https://svnckh.tainangviet.vn`.
- Redirect URL phải có `https://svnckh.tainangviet.vn/`; giữ URL dev nếu còn dùng.
- Kiểm tra Authentication → Rate Limits: Supabase vẫn áp dụng giới hạn riêng khi dùng Custom SMTP. Điều chỉnh theo tải thực tế, không mặc định gửi vô hạn.
- Tắt click tracking cho email xác thực để không thay đổi link PKCE/khôi phục.
- Thử đăng ký bằng một email test được chủ hộp thư đồng ý, kiểm tra Resend Logs và Auth Logs, mở link trên cùng trình duyệt bắt đầu đăng ký; tiếp tục thử quên mật khẩu.
- Không dùng admin API để tự xác nhận email thay cho việc kiểm thử SMTP.

Theo [giới hạn Resend](https://resend.com/docs/knowledge-base/account-quotas-and-limits), tại thời điểm chuẩn bị: Free có 100 email/ngày và 3.000 email/tháng, gồm email gửi/nhận, tối đa 3 domain xác minh. Gửi lại và khôi phục cũng dùng quota. Kiểm tra lại dashboard trước khi vận hành.
